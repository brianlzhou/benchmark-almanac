// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Multi-task PPO',
    score: 18.0,
    setting: 'Zero-shot after 56 training tasks',
    trials: 3,
    metrics: { successSE: 10.0, meanReturn: 115.79, returnSE: 18.0, trainTasks: 56 },
  },
  {
    model: 'Compositional PPO',
    score: 8.0,
    setting: 'Zero-shot after 56 training tasks',
    trials: 3,
    metrics: { successSE: 0.0, meanReturn: 64.26, returnSE: 7.5, trainTasks: 56 },
  },
  {
    model: 'Multi-task PPO',
    score: 41.0,
    setting: 'Zero-shot after 224 training tasks',
    trials: 3,
    metrics: { successSE: 0.0, meanReturn: 201.74, returnSE: 26.9, trainTasks: 224 },
  },
  {
    model: 'Compositional PPO',
    score: 88.0,
    setting: 'Zero-shot after 224 training tasks',
    trials: 3,
    metrics: { successSE: 10.0, meanReturn: 302.44, returnSE: 12.2, trainTasks: 224 },
  },
];
const board: Leaderboard = {
  headline:
    'Section 5.2 evaluates zero-shot success on all unseen tasks of the full CompoSuite benchmark after uniform sampling of 56 or 224 training tasks. Table 2 reports means and standard errors across three seeds. Success rates are shown as percentages.',
  stats: {
    successSE: { name: 'Success standard error', unit: '%', better: 'lower' },
    meanReturn: { name: 'Mean return', unit: 'score', better: 'higher' },
    returnSE: { name: 'Return standard error', unit: 'score', better: 'lower' },
    trainTasks: { name: 'Training tasks', unit: 'count' },
  },
  benchmark: 'composuite',
  terms: 'Results from Table 2 of arXiv:2207.04136.',
  url: 'https://arxiv.org/abs/2207.04136',
  feed: 'https://arxiv.org/pdf/2207.04136',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '39f76e25c39654778c3e58f3aaa88021a29f6e44b140d464c6daaf12ee169027', rows);
  },
};
export default board;
