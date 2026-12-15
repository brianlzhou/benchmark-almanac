// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'LSTM', score: 46.34 },
  { model: 'CNN+LSTM', score: 48.87 },
  { model: 'FiLM', score: 53.2 },
  { model: 'mDETR', score: 82.65 },
  { model: 'NSCL', score: 89.09 },
  { model: 'NSVQA', score: 92.8, trials: 3, metrics: { seedSD: 0.4 } },
  { model: 'P-NSVQA', score: 95.76, trials: 3, metrics: { seedSD: 0.1 } },
];
const board: Leaderboard = {
  headline:
    'Figure 3 gives accuracy on the default Super-CLEVR dataset with training and evaluation in the same domain. The default uses medium visual complexity, standard redundancy, balanced concepts and random composition.',
  stats: { seedSD: { name: 'Standard deviation over three seeds', unit: '%', better: 'lower' } },
  benchmark: 'super-clevr',
  terms: 'Results from Figure 3 and Section 4 of arXiv:2212.00259.',
  url: 'https://arxiv.org/abs/2212.00259',
  feed: 'https://arxiv.org/pdf/2212.00259',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '076e3cc46eb847e05e96a614bfe62aff60ecb6109d0cec94207d56ecbdce4e05', rows);
  },
};
export default board;
