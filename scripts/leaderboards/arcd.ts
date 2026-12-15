// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Sliding Win. + Dist.', score: 14.2, metrics: { em: 0.07, sm: 58.4 } },
  { model: 'Embedding fastText', score: 15.3, metrics: { em: 0.36, sm: 73.1 } },
  { model: 'TF-IDF Reader', score: 5.6, metrics: { em: 0.22, sm: 75.3 } },
  { model: 'QANet fastText', score: 38.6, setting: 'Trained on Arabic-SQuAD', metrics: { em: 11, sm: 83.2 } },
  { model: 'BERT', score: 51.3, setting: 'Multilingual BERT-Base trained on Arabic-SQuAD', metrics: { em: 19.6, sm: 91.4 } },
];
const board: Leaderboard = {
  headline:
    'Table 5 reports macro token F1 for document readers on all 1,395 ARCD questions. It also gives exact match and sentence match.',
  stats: {
    em: { name: 'Exact match', unit: '%', better: 'higher' },
    sm: { name: 'Sentence match', unit: '%', better: 'higher' },
  },
  benchmark: 'arcd',
  terms: 'Results from Table 5 (p. 8) of arXiv:1906.05394.',
  url: 'https://arxiv.org/abs/1906.05394',
  feed: 'https://arxiv.org/pdf/1906.05394',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '579068c0b3a61391e0bfcb3dcdf40a2a93192277f6a6d2d6dee4c1a588faddc2', rows);
  },
};
export default board;
