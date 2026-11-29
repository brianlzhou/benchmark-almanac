// NALA: Numeric Adaptive Learning Assessment on Kaggle Benchmarks (pramodparupudi), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'nala-numeric-adaptive-learning-assessment',
  url: 'https://www.kaggle.com/benchmarks/pramodparupudi/nala-numeric-adaptive-learning-assessment',
  feed: kaggleFeed('pramodparupudi', 'nala-numeric-adaptive-learning-assessment'),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows('pramodparupudi', 'nala-numeric-adaptive-learning-assessment', "(Overall)", 1),
};

export default board;
