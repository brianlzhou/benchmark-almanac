import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// The Baseline table in README.md, lines 229–241, reports mean reward on all 30 episodes. The calibration note on line 256 identifies the run.
const rows: LeaderboardRow[] = [
  {
    model: 'Opus 4.8',
    setting: 'Author baseline · 30 generated episodes · 16,000 output tokens maximum',
    score: 0.267,
    metrics: {
      truncated: 15,
      completed: 15,
      completedReward: 0.535,
      exact: 6,
      bindingError: 6,
      consistentError: 3,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'nodal-pricing-lmp',
  url: 'https://github.com/JWilksBooth/nodal-pricing-lmp#baseline',
  feed: 'https://raw.githubusercontent.com/JWilksBooth/nodal-pricing-lmp/main/README.md',
  terms: 'The authors publish these benchmark results in their project repository.',
  static: 'paper',
  headline:
    'The authors report mean reward across all 30 generated episodes in their Opus 4.8 baseline. The run used a 16,000-token output limit. Half the episodes reached that limit.',
  stats: {
    truncated: {
      name: 'Truncated episodes',
      unit: 'count',
      better: 'lower',
      note: 'The model reached the output limit in 15 of 30 episodes.',
    },
    completed: { name: 'Completed episodes', unit: 'count', better: 'higher' },
    completedReward: {
      name: 'Mean reward on completed episodes',
      unit: 'score',
      better: 'higher',
      note: 'This mean covers the 15 completed episodes only.',
    },
    exact: {
      name: 'Exact results',
      unit: 'count',
      better: 'higher',
      note: 'The authors count six exact results among 15 completed episodes.',
    },
    bindingError: {
      name: 'Correct structure with the wrong binding set',
      unit: 'count',
      better: 'lower',
      note: 'The authors count six such results among 15 completed episodes.',
    },
    consistentError: {
      name: 'Consistent but incorrect results',
      unit: 'count',
      better: 'lower',
      note: 'The authors count three such results among 15 completed episodes.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '7cfb2fcd6ca069f5e664b40a798c1a48c49bfa867fbb29955b3d4a8b36a216ac', rows);
  },
};
export default board;
