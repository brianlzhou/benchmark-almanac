import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.271.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.13950';

export default {
  benchmark: 'fineweb-posq',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from FineWeb-PosQ (EMNLP 2025 Findings, 2025.findings-emnlp.271, Table 1), licensed under CC BY 4.0.',
  parts: {
    begin: { name: 'Beginning Segment', group: 'FineWeb-PosQ Position', unit: 'score', better: 'higher' },
    middle: { name: 'Middle Segment', group: 'FineWeb-PosQ Position', unit: 'score', better: 'higher' },
    end: { name: 'End Segment', group: 'FineWeb-PosQ Position', unit: 'score', better: 'higher' },
    squad_posq: { name: 'SQuAD-PosQ Mean NDCG@10', group: 'Companion Dataset', unit: 'score', better: 'higher' },
  },
  stats: {
    fineweb_psi: { name: 'FineWeb-PosQ Position Sensitivity Index (PSI)', unit: 'score', better: 'lower' },
    squad_psi: { name: 'SQuAD-PosQ Position Sensitivity Index (PSI)', unit: 'score', better: 'lower' },
  },
  headline:
    'Unweighted mean NDCG@10 (0 to 100 scale) across the beginning, middle, and end passage segments of the full 25,775-question FineWeb-PosQ dataset from Table 1 (EMNLP 2025 Findings). Higher is better. ColBERT and reranker rows evaluated only on the 3,000-question Tiny subset are excluded to keep all rows on the canonical full split.',
  aliases: {
    'bge-m3-dense': 'bge-m3',
    'Qwen3-Embedding-0.6B': 'qwen3-embedding-0-6b',
    'Qwen3-Embedding-4B': 'qwen3-embedding-4b',
    'Qwen3-Embedding-8B': 'qwen3-embedding-8b',
    'text-embedding-3-large': 'text-embedding-3-large',
    'gte-Qwen2-7B-instruct': 'gte-qwen2-7b-instruct',
    'NV-embed-v2': 'nv-embed-v2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    // Restrict strictly to the full-dataset models (Sparse + Dense Embedding-based Retrievers).
    // ColBERT-style and Full-interaction Reranker models are evaluated only on the Tiny subset (Section 4.1).
    const sec = sliceBetween(text, /^\s*Sparse Retrievers\s*$/m, /ColBERT-style Late-interaction Models/i, 5000);
    const re = /^\s*([A-Za-z0-9._-]+)\*?\s+((?:\d+\.\d+\s+){10}\d+\.\d+)\s*$/;
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(re);
      if (!m) continue;
      // Trailing '*' in Table 1 indicates PSI >= 0.03 (not a fine-tuned model).
      const model = guardSnapshot(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      const [s0, s100, s200, s300, s400, s500, squadPsi, fwBegin, fwMiddle, fwEnd, fwPsi] = nums;
      const fwMean = round((fwBegin + fwMiddle + fwEnd) / 3, 2);
      const squadMean = round((s0 + s100 + s200 + s300 + s400 + s500) / 6, 2);
      rows.push({
        model,
        score: fwMean,
        metrics: {
          begin: fwBegin,
          middle: fwMiddle,
          end: fwEnd,
          squad_posq: squadMean,
          fineweb_psi: fwPsi,
          squad_psi: squadPsi,
        },
      });
    }
    if (rows.length !== 11) throw new Error(`fineweb-posq: expected 11 full-dataset rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
