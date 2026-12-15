// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Schema-guided DST', score: 25.4, setting: 'SGD-All', metrics: { intent: 90.6, slots: 96.5, averageGoal: 56 } },
];
const board: Leaderboard = {
  headline:
    'Table 4 reports joint goal accuracy on the full Schema-Guided Dialogue test set. SGD-All uses the full training set. Scores are shown as percentages.',
  stats: {
    intent: { name: 'Active intent accuracy', unit: '%', better: 'higher' },
    slots: { name: 'Requested slot F1', unit: '%', better: 'higher' },
    averageGoal: { name: 'Average goal accuracy', unit: '%', better: 'higher' },
  },
  benchmark: 'schema-guided-dialogue',
  terms: 'Results from Table 4 (p. 7) of arXiv:1909.05855.',
  url: 'https://arxiv.org/abs/1909.05855',
  feed: 'https://arxiv.org/pdf/1909.05855',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '2877282988c949387ba32a7ba15d9d1e3ecbc8bbb2346984d48ac392774534ba', rows);
  },
};
export default board;
