import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.19365';

const MODEL_MAP: Record<string, string> = {
  'Qwen3 Embedding 8B': 'Qwen3-Embedding-8B',
  'Qwen3 Embedding 4B': 'Qwen3-Embedding-4B',
  'Qwen3 Embedding 0.6B': 'Qwen3-Embedding-0.6B',
  'Text Embedding 3 Large': 'text-embedding-3-large',
  'Text Embedding 3 Small': 'text-embedding-3-small',
  'Text Embedding Ada 002': 'text-embedding-ada-002',
  'BGE M3': 'BGE-M3',
  'Gemini Embedding': 'Gemini Embedding 001',
  'EmbeddingGemma': 'EmbeddingGemma-300M',
};

export default {
  benchmark: 'mleb',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MLEB (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline: 'MLEB task-average NDCG@10 score across ten legal retrieval datasets from Table 2, with Judicial, Contractual, and Regulatory domain averages in parts and domain-weighted average NDCG@10 in stats.',
  parts: {
    judicial: { name: 'Judicial', group: 'Domain' },
    contractual: { name: 'Contractual', group: 'Domain' },
    regulatory: { name: 'Regulatory', group: 'Domain' },
  },
  stats: {
    domainAvg: { name: 'Domain Average NDCG@10', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /embedding models on MLEB/i.test(x.caption),
    );
    if (!t) throw new Error('mleb: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const taskAvg = firstNum(r[2]);
      if (taskAvg === undefined) continue;

      const metrics: Record<string, number> = {};
      const domainAvg = firstNum(r[3]);
      const judicial = firstNum(r[4]);
      const contractual = firstNum(r[5]);
      const regulatory = firstNum(r[6]);
      if (domainAvg !== undefined) metrics.domainAvg = round(domainAvg, 2);
      if (judicial !== undefined) metrics.judicial = round(judicial, 2);
      if (contractual !== undefined) metrics.contractual = round(contractual, 2);
      if (regulatory !== undefined) metrics.regulatory = round(regulatory, 2);

      const mapped = MODEL_MAP[raw] ?? raw;
      rows.push({
        model: guardSnapshot(mapped),
        score: round(taskAvg, 2),
        metrics,
      });
    }

    if (rows.length < 20) throw new Error(`mleb: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
