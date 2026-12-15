// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'BM25',
    score: 21.03,
    setting: 'First-stage retrieval',
    metrics: { r1: 12.08, r50: 70, medMrr: 6.26, medR1: 4.98, medR50: 14.05, newsMrr: 57.49, newsR1: 48.37, newsR50: 85.67 },
  },
  {
    model: 'DE w/ BM25 Neg',
    score: 53.96,
    setting: 'First-stage retrieval',
    metrics: { r1: 41.53, r50: 91.33, medMrr: 4.39, medR1: 2.93, medR50: 16.4, newsMrr: 14.02, newsR1: 9.91, newsR50: 38.04 },
  },
  { model: 'BM25 → CE w/ BM25 Neg', score: 56.8, setting: 'Rerank the top 50 passages', metrics: { r1: 48.83, r50: 70 } },
  { model: 'BM25 → CE w/ DE Neg', score: 57.62, setting: 'Rerank the top 50 passages', metrics: { r1: 51.52, r50: 70 } },
  {
    model: 'DE w/ BM25 Neg → CE w/ DE Neg',
    score: 74.21,
    setting: 'Rerank the top 50 passages',
    metrics: { r1: 66.03, r50: 91.33 },
  },
];
const board: Leaderboard = {
  headline:
    'Tables 4 and 5 report MRR@10 on the full DuReader retrieval test set for both retrievers and reranking systems. Tables 7 and 8 measure transfer to two additional datasets.',
  parts: {
    medMrr: { name: 'MRR@10', unit: '%', better: 'higher', group: 'cMedQA · zero-shot' },
    medR1: { name: 'Recall@1', unit: '%', better: 'higher', group: 'cMedQA · zero-shot' },
    medR50: { name: 'Recall@50', unit: '%', better: 'higher', group: 'cMedQA · zero-shot' },
    newsMrr: { name: 'MRR@10', unit: '%', better: 'higher', group: 'cCOVID-News · zero-shot' },
    newsR1: { name: 'Recall@1', unit: '%', better: 'higher', group: 'cCOVID-News · zero-shot' },
    newsR50: { name: 'Recall@50', unit: '%', better: 'higher', group: 'cCOVID-News · zero-shot' },
  },
  stats: { r1: { name: 'Recall@1', unit: '%', better: 'higher' }, r50: { name: 'Recall@50', unit: '%', better: 'higher' } },
  benchmark: 'dureader-retrieval',
  terms: 'Results from Tables 4, 5, 7 and 8 (pp. 6–7) of arXiv:2203.10232.',
  url: 'https://arxiv.org/abs/2203.10232',
  feed: 'https://arxiv.org/pdf/2203.10232',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '231efa9eb3d66f5d9cd07ae6a737dcd7c9988354fec066c6469251b8d9f0f923', rows);
  },
};
export default board;
