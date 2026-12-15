import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Sections 3.1, 3.3 and 4.1, Tables 1 and 2, nDCG@5 columns for document-type and chunk ranking.
const rows: PaperComponents[] = [
  {
    model: 'GPT-o3',
    metrics: {
      documentNdcg: 0.77,
      chunkNdcg: 0.351,
      documentMap: 0.829,
      chunkMap: 0.257,
      documentMrr: 0.875,
      chunkMrr: 0.538,
    },
    setting: 'Zero-shot · retrieval only · 80/20 split',
    link: 'https://arxiv.org/html/2508.14052#S3.T1',
  },
  {
    model: 'Claude-Opus-4',
    metrics: {
      documentNdcg: 0.773,
      chunkNdcg: 0.418,
      documentMap: 0.84,
      chunkMap: 0.307,
      documentMrr: 0.875,
      chunkMrr: 0.568,
    },
    setting: 'Zero-shot · retrieval only · 80/20 split',
    link: 'https://arxiv.org/html/2508.14052#S3.T1',
  },
  {
    model: 'Claude-Sonnet-4',
    metrics: {
      documentNdcg: 0.783,
      chunkNdcg: 0.419,
      documentMap: 0.849,
      chunkMap: 0.296,
      documentMrr: 0.892,
      chunkMrr: 0.567,
    },
    setting: 'Zero-shot · retrieval only · 80/20 split',
    link: 'https://arxiv.org/html/2508.14052#S3.T1',
  },
];

const board: Leaderboard = {
  benchmark: 'finagentbench',
  url: 'https://arxiv.org/abs/2508.14052',
  feed: 'https://arxiv.org/html/2508.14052',
  terms: 'Results from arXiv:2508.14052.',
  static: 'paper',
  headline:
    'We average zero-shot nDCG@5 for the document-type and chunk ranking tasks, weighting each task equally on the published 0–1 scale.',
  parts: {
    documentNdcg: { name: 'Document types · nDCG@5', unit: 'score', better: 'higher', group: 'nDCG@5' },
    chunkNdcg: { name: 'Chunks · nDCG@5', unit: 'score', better: 'higher', group: 'nDCG@5' },
    documentMap: { name: 'Document types · MAP@5', unit: 'score', better: 'higher', group: 'MAP@5' },
    chunkMap: { name: 'Chunks · MAP@5', unit: 'score', better: 'higher', group: 'MAP@5' },
    documentMrr: { name: 'Document types · MRR@5', unit: 'score', better: 'higher', group: 'MRR@5' },
    chunkMrr: { name: 'Chunks · MRR@5', unit: 'score', better: 'higher', group: 'MRR@5' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '39f30e613d7b3f028fdb80c0d9b0efabf9812b2cb5e4e167e46938a0f0dab8e8',
      completePaperScores(rows, { kind: 'mean', keys: ['documentNdcg', 'chunkNdcg'] }),
    );
  },
};
export default board;
