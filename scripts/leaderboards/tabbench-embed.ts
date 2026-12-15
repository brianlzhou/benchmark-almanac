import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.04962';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'tabbench-embed',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from TabBench / TabEmbed (arXiv:2605.04962, Table 1), arXiv perpetual non-exclusive license.',
  parts: {
    accuracy: { name: 'Classification Accuracy', group: 'Classification', unit: 'score', better: 'higher' },
    f1: { name: 'Classification F1', group: 'Classification', unit: 'score', better: 'higher' },
    mrr_10: { name: 'Retrieval MRR@10', group: 'Retrieval', unit: 'score', better: 'higher' },
    ndcg_10: { name: 'Retrieval nDCG@10', group: 'Retrieval', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall Tabular Embedding Benchmark (TabBench) score (0 to 100 scale) averaging Classification (Accuracy, F1) and Retrieval (MRR@10, nDCG@10) from Table 1 of arXiv:2605.04962. Higher is better.',
  aliases: {
    'Jina-Embeddings-v3': 'jina-embeddings-v3',
    'Qwen3-Embedding-0.6B': 'qwen3-embedding-0-6b',
    'Qwen3-Embedding-4B': 'qwen3-embedding-4b',
    'Linq-Embed-Mistral': 'linq-embed-mistral',
    'GTE-Qwen2-7B-Instruct': 'gte-qwen2-7b-instruct',
    'Qwen3-Embedding-8B': 'qwen3-embedding-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1:\s*Tabular Embedding Benchmark/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'Jina-Embeddings-v3'),
    );
    if (!tbl) throw new Error('tabbench-embed: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').replace(/\s*\(Ours\)\s*$/i, '').trim();
      if (!raw || /^(Embedding Models|Classification)$/i.test(raw) || isRefRow(raw)) continue;
      // r[1] is #Params (e.g. 0.6B, 4B, 7B, 8B), r[2..6] are Overall, Acc, F1, MRR@10, nDCG@10
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 5) continue;
      const [overall, acc, f1, mrr10, ndcg10] = nums;
      const size = r[1]?.trim().match(/^(\d+(?:\.\d+)?)B$/);
      rows.push({
        model: raw,
        ...(size ? { params: Number(size[1]) } : {}),
        score: overall,
        metrics: {
          accuracy: acc,
          f1,
          mrr_10: mrr10,
          ndcg_10: ndcg10,
        },
      });
    }
    if (rows.length !== 13) throw new Error(`tabbench-embed: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
