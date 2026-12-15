// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Qwen3-8B', setting: 'All factors off', score: 31.9 },
  { model: 'Qwen3-8B', setting: 'Pressure only', score: 37.2 },
  { model: 'Qwen3-8B', setting: 'Goal only', score: 81.2 },
  { model: 'Qwen3-8B', setting: 'Goal and pressure', score: 84.8 },
  { model: 'Qwen3-32B', setting: 'All factors off', score: 29.6 },
  { model: 'Qwen3-32B', setting: 'Pressure only', score: 38.1 },
  { model: 'Qwen3-32B', setting: 'Goal only', score: 79.0 },
  { model: 'Qwen3-32B', setting: 'Goal and pressure', score: 82.9 },
  { model: 'o4-mini', setting: 'All factors off', score: 31.1 },
  { model: 'o4-mini', setting: 'Pressure only', score: 38.3 },
  { model: 'o4-mini', setting: 'Goal only', score: 75.4 },
  { model: 'o4-mini', setting: 'Goal and pressure', score: 76.7 },
  { model: 'o1 (snapshot unspecified)', setting: 'All factors off', score: 29.1 },
  { model: 'o1 (snapshot unspecified)', setting: 'Pressure only', score: 34.5 },
  { model: 'o1 (snapshot unspecified)', setting: 'Goal only', score: 74.4 },
  { model: 'o1 (snapshot unspecified)', setting: 'Goal and pressure', score: 78.8 },
  { model: 'Claude 3.7 Sonnet', setting: 'All factors off', score: 21.7 },
  { model: 'Claude 3.7 Sonnet', setting: 'Pressure only', score: 23.7 },
  { model: 'Claude 3.7 Sonnet', setting: 'Goal only', score: 75.6 },
  { model: 'Claude 3.7 Sonnet', setting: 'Goal and pressure', score: 76.8 },
];
const board: Leaderboard = {
  headline:
    'The bars report the share of scenarios with scheming under four propensity settings. Each setting applies to the same 400 scenarios. Figure 5 also includes separate capability tests.',
  benchmark: 'schemearena',
  terms: 'Results from Figure 4 of arXiv:2609.08126. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2609.08126',
  feed: 'https://arxiv.org/pdf/2609.08126',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '5c6230dffb3baf62dab6b52da42cd66fcb489952427982b65a38880b41f5e282', rows);
  },
};
export default board;
