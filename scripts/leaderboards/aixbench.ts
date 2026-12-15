import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 2 "Automatic Comparison on Correctness over 175 samples", page 5 of the arXiv PDF
const rows: LeaderboardRow[] = [
  { model: 'aiXcoder XL', score: 68.68, metrics: { passed: 86, passAtOne: 49.14 } },
  { model: 'GitHub Copilot', score: 69.55, metrics: { passed: 81, passAtOne: 46.29 } },
];

const board: Leaderboard = {
  benchmark: 'aixbench',
  url: 'https://arxiv.org/abs/2206.13179',
  feed: 'https://arxiv.org/pdf/2206.13179',
  terms: 'Results from arXiv:2206.13179.',
  static: 'paper',
  headline:
    'The authors average the share of passing tests across 175 generated methods. Pass@1 counts only methods that pass every test. The 161 manual examples use separate criteria.',
  stats: {
    passed: {
      name: 'Samples passed',
      unit: 'count',
      better: 'higher',
      note: 'Samples whose generated method passes all tests, out of 175.',
    },
    passAtOne: {
      name: 'Pass@1',
      unit: '%',
      better: 'higher',
      note: 'Share of methods that passed all tests on the first attempt.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '34f5304aa43d0c5baa3555311d435a9c5c5de917aba0ee755954502670d6c7be', rows);
  },
};
export default board;
