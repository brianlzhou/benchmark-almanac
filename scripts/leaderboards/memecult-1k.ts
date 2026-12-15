import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Qwen3VL-2B': 'Qwen3-VL-2B-Instruct',
  'Qwen3VL-4B': 'Qwen3-VL-4B-Instruct',
  'Qwen3VL-8B': 'Qwen3-VL-8B-Instruct',
};

function meanTriplet(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const nums = raw.split('|').map((s) => firstNum(s)).filter((v): v is number => v !== undefined);
  if (nums.length !== 3) return undefined;
  return round((nums[0] + nums[1] + nums[2]) / 3, 2);
}

const board: Leaderboard = {
  benchmark: 'memecult-1k',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.01772',
  feed: 'https://arxiv.org/html/2609.01772',
  terms: 'Table 1 from the MemeCULT-1K paper (arXiv:2609.01772, CC BY 4.0).',
  headline: 'Context-aware SBERT similarity (x100) averaged across English, Bengali, and Hindi South Asian memes.',
  stats: {
    memeOnlySbert: { name: 'Meme-Only SBERT Similarity', unit: '%' },
    contextBertF1: { name: 'Context-Aware BERTScore F1', unit: '%' },
    contextBleurt: { name: 'Context-Aware BLEURT', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.01772');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /MemeCULT-1K/i.test(t.caption));
    if (!tbl) throw new Error('MemeCULT-1K Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const memeSbert = meanTriplet(r[1]);
      const ctxSbert = meanTriplet(r[2]);
      const ctxBert = meanTriplet(r[5]);
      const ctxBleurt = meanTriplet(r[8]);
      if (ctxSbert === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: ctxSbert,
        metrics: {
          ...(memeSbert !== undefined ? { memeOnlySbert: memeSbert } : {}),
          ...(ctxBert !== undefined ? { contextBertF1: ctxBert } : {}),
          ...(ctxBleurt !== undefined ? { contextBleurt: ctxBleurt } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
