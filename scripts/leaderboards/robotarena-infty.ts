import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Figure 6 on page 8 reports relative skill from all 8,749 human comparisons. Figure 7 reports automated progress. Page 25 describes the 70 environments and Bradley–Terry model.
const rows: LeaderboardRow[] = [
  {
    model: 'Octo',
    score: 1.0816,
    setting: 'Human preference · BridgeSim · 70 environments',
    metrics: { bridge: 28.0, droid: 5.11, rh20t: 9.73, pose: 20.54, color: 18.54, background: 20.26 },
  },
  {
    model: 'SpatialVLA',
    score: 1.0819,
    setting: 'Human preference · BridgeSim · 70 environments',
    metrics: { bridge: 25.63, droid: 0.2, rh20t: 5.71, pose: 22.17, color: 26.02, background: 22.42 },
  },
  {
    model: 'RoboVLM',
    score: 1.1526,
    setting: 'Human preference · BridgeSim · 70 environments',
    metrics: { bridge: 29.37, droid: 0.94, rh20t: 19.05, color: 32.47, background: 26.28 },
  },
  {
    model: 'Cogact',
    score: 1.1736,
    setting: 'Human preference · BridgeSim · 70 environments',
    metrics: { bridge: 29.99, droid: 1.43, rh20t: 2.3, color: 31.63, background: 29.85 },
  },
  {
    model: 'OpenPIZero',
    score: 1.328,
    setting: 'Human preference · BridgeSim · 70 environments',
    metrics: { bridge: 45.55, droid: 4.97, rh20t: 10.62, pose: 36.05, color: 42.08, background: 39.4 },
  },
  {
    model: 'X-VLA',
    score: 1.2932,
    setting: 'Human preference · BridgeSim · 70 environments',
    metrics: { bridge: 42.08, droid: 0.14, rh20t: 0.0, pose: 34.25, color: 37.69, background: 33.97 },
  },
];

const board: Leaderboard = {
  benchmark: 'robotarena-infty',
  url: 'https://arxiv.org/abs/2510.23571',
  feed: 'https://arxiv.org/pdf/2510.23571',
  terms: 'Results from arXiv:2510.23571.',
  static: 'paper',
  headline:
    'The authors rank six policies by relative skill from 8,749 human comparisons across 70 BridgeSim environments. They exponentiate the Bradley–Terry scores. Automated progress percentages appear separately. The human ranking places SpatialVLA ahead of Octo. The automated BridgeSim scores reverse that order.',
  stats: {
    bridge: {
      name: 'BridgeSim progress',
      unit: '%',
      better: 'higher',
      note: 'Figure 7a reports the automated task progress score for BridgeSim.',
    },
    droid: {
      name: 'DROIDSim progress',
      unit: '%',
      better: 'higher',
      note: 'Figure 7a reports the automated task progress score for DROIDSim.',
    },
    rh20t: {
      name: 'RH20TSim progress',
      unit: '%',
      better: 'higher',
      note: 'Figure 7a reports the automated task progress score for RH20TSim.',
    },
    pose: {
      name: 'BridgeSim with changed object poses',
      unit: '%',
      better: 'higher',
      note: 'Figure 7b reports automated task progress. Two labels overlap and remain unresolved.',
    },
    color: {
      name: 'BridgeSim with shifted colors',
      unit: '%',
      better: 'higher',
      note: 'Figure 7b reports automated task progress after a color shift.',
    },
    background: {
      name: 'BridgeSim with a changed background',
      unit: '%',
      better: 'higher',
      note: 'Figure 7b reports automated task progress after a background change.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, 'd08b1e9db69b3e2efbb9e51be4044370272927d0d53c97807368bfdb42892ba9', rows);
  },
};
export default board;
