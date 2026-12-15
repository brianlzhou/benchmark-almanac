import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// PMLR supplementary PDF Appendix B, page 2, Table 3, final 2021 Stage 1 evaluation.
const rows: LeaderboardRow[] = [
  { model: 'thriftysnipe', setting: '2021 · Stage 1', submitter: 'thriftysnipe', score: -11586, metrics: {} },
  { model: 'decimalswift', setting: '2021 · Stage 1', submitter: 'decimalswift', score: -14714, metrics: {} },
  { model: 'grumpyzebra', setting: '2021 · Stage 1', submitter: 'grumpyzebra', score: -29333, metrics: {} },
  { model: 'dopeytacos', setting: '2021 · Stage 1', submitter: 'dopeytacos', score: -35920, metrics: {} },
];

const board: Leaderboard = {
  benchmark: 'real-robot-challenge-2021',
  url: 'https://proceedings.mlr.press/v176/bauer22a/bauer22a-supp.pdf',
  feed: 'https://proceedings.mlr.press/v176/bauer22a/bauer22a-supp.pdf',
  terms: 'The authors report the results in the paper supplement in PMLR.',
  static: 'paper',
  headline:
    'Official median score in Stage 1 of the 2021 Real Robot Challenge. Each row identifies a team policy. Higher, less negative returns rank better.',
  harnesses: 'system',
  async fetch() {
    return paperChartRows(board.feed, '45ba70f9a151ab486727130e1f16855e4ca3997547805e288af2c8823e656702', rows);
  },
};
export default board;
