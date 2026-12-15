import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-industry.162.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2510.02938';

export default {
  benchmark: 'cdr-benchmark',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from CDR Benchmark (EMNLP 2025 Industry, Table 3), licensed under CC BY 4.0.`,
  parts: {
    turn_ndcg10: { name: 'Turn NDCG@10', unit: 'score', better: 'higher' },
    chunk_ndcg10: { name: 'Sliding Chunk (k=3) NDCG@10', unit: 'score', better: 'higher' },
    session_ndcg10: { name: 'Session NDCG@10', unit: 'score', better: 'higher' },
    turn_r10: { name: 'Turn Recall@10', unit: 'score', better: 'higher' },
    session_r10: { name: 'Session Recall@10', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean NDCG@10 across the three retrieval granularities (Turn-based, Sliding chunk k=3, and Session-based) for all 16 embedding models evaluated in Table 3 of the CDR Benchmark paper (EMNLP 2025 Industry Track).',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Turn\s+Sliding chunk \(k=3\)\s+Session/i,
      /Table 3:\s*Performance comparison of 16 embedding models/i,
      5000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 11,
      maxNums: 11,
      skipRe: /^(?:Commercial|Open Source|Model|NDCG@10)/i,
    });
    const rows = parsed.map((r) => ({
      model: r.label,
      score: round((r.nums[0] + r.nums[3] + r.nums[6]) / 3, 4),
      metrics: {
        turn_ndcg10: r.nums[0],
        chunk_ndcg10: r.nums[3],
        session_ndcg10: r.nums[6],
        turn_r10: r.nums[1],
        session_r10: r.nums[7],
      },
    }));
    if (rows.length < 16) throw new Error(`cdr-benchmark: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
