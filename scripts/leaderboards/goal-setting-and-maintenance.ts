// Goal Setting and Maintenance on Kaggle Benchmarks (sarysary), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'goal-setting-and-maintenance',
  url: 'https://www.kaggle.com/benchmarks/sarysary/goal-setting-and-maintenance',
  feed: kaggleFeed('sarysary', 'goal-setting-and-maintenance'),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows('sarysary', 'goal-setting-and-maintenance', "(Overall)", 1),
};

export default board;
