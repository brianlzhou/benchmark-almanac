// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'T5 XL (3B)',
    setting: 'NQ reranking',
    harness: 'Retrieve-then-read with GTR and FiD',
    score: 65.5,
    params: 3,
    metrics: { em: 41.1, autoAIS: 66.3, stderr: 1.5 },
  },
  {
    model: 'T5 XL (3B)',
    setting: 'AutoAIS reranking',
    harness: 'Retrieve-then-read with GTR and FiD',
    score: 71.4,
    params: 3,
    metrics: { em: 53.3, stderr: 1.4 },
  },
  {
    model: 'PaLM 540B',
    setting: '64 BM25-selected examples',
    harness: 'Post-hoc retrieval with GTR',
    score: 55.6,
    params: 540,
    metrics: { em: 49.5, autoAIS: 53.9, stderr: 1.5 },
  },
  {
    model: 'PaLM 540B',
    setting: '64 BM25-selected examples, AutoAIS reranking',
    harness: 'Post-hoc retrieval with GTR',
    score: 59,
    params: 540,
    metrics: { em: 49.5, stderr: 1.5 },
  },
  {
    model: 'PaLM 540B',
    setting: '64 random examples',
    harness: 'Low-resource post-hoc retrieval with BM25',
    score: 48.6,
    params: 540,
    metrics: { em: 39.5, autoAIS: 41.9, stderr: 1.6 },
  },
  {
    model: 'PaLM 540B',
    setting: 'Fine-tuned',
    harness: 'LLM as retriever with BM25 paragraph selection',
    score: 46,
    params: 540,
    metrics: { em: 50.1, autoAIS: 41.5, stderr: 1.6 },
  },
];
const board: Leaderboard = {
  headline:
    'Gold AIS is the percentage of attributable answers under the authors’ evaluation protocol. Five raters vote on each of 1,000 randomly selected questions. Scores belong to the complete retrieval systems. The paper reports bootstrap standard errors.',
  harnesses: 'system',
  stats: {
    em: { name: 'Exact match', unit: '%', better: 'higher' },
    autoAIS: { name: 'AutoAIS', unit: '%', better: 'higher', note: 'Omitted for systems using AutoAIS to select passages.' },
    stderr: { name: 'AIS standard error', unit: '%' },
  },
  benchmark: 'attributed-qa',
  terms: 'Results from Table 1 and Sections 4.3 and 5 of arXiv:2212.08037.',
  url: 'https://arxiv.org/abs/2212.08037',
  feed: 'https://arxiv.org/pdf/2212.08037',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '0b493430aaf8a448b1d17d1132ae3f2e0c0fd0655d570f0ea46c924397959502', rows);
  },
};
export default board;
