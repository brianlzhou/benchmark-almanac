import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-Emb-8B': 'Qwen3-Embedding-8B',
  'Qwen3-Emb-0.6B': 'Qwen3-Embedding-0.6B',
  'OpenAI-3-large': 'text-embedding-3-large',
  'OpenAI-3-small': 'text-embedding-3-small',
};

const board: Leaderboard = {
  benchmark: 'geopoliticalqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.12617',
  feed: 'https://arxiv.org/html/2610.12617',
  terms: 'Table 6 from the GeopoliticalQA paper (arXiv:2610.12617, CC BY 4.0).',
  headline: 'Chunk-level nDCG@10 (scaled to percentage) across 4,980 queries over 55,353 geopolitical intelligence chunks.',
  stats: {
    chunkMrr10: { name: 'Chunk MRR@10', unit: '%' },
    chunkR10: { name: 'Chunk Recall@10', unit: '%' },
    docR10: { name: 'Document Recall@10', unit: '%' },
    docR1: { name: 'Document Recall@1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.12617');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /Retrieval leaderboard/i.test(t.caption));
    if (!tbl) throw new Error('GeopoliticalQA Table 6 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^System$/i.test(name) || /^BM25$/i.test(name) || isRefRow(name)) continue;
      const docR1 = firstNum(r[2]);
      const docR10 = firstNum(r[3]);
      const chunkR10 = firstNum(r[4]);
      const ndcg10 = firstNum(r[5]);
      const mrr10 = firstNum(r[6]);
      if (ndcg10 === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: round(ndcg10 * 100, 1),
        metrics: {
          ...(mrr10 !== undefined ? { chunkMrr10: round(mrr10 * 100, 1) } : {}),
          ...(chunkR10 !== undefined ? { chunkR10: round(chunkR10 * 100, 1) } : {}),
          ...(docR10 !== undefined ? { docR10: round(docR10 * 100, 1) } : {}),
          ...(docR1 !== undefined ? { docR1: round(docR1 * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
