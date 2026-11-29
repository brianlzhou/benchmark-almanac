// Autodidact-AGI on Kaggle Benchmarks (kennop), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'autodidact-agi',
  url: 'https://www.kaggle.com/benchmarks/kennop/autodidact-agi',
  feed: kaggleFeed('kennop', 'autodidact-agi'),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows('kennop', 'autodidact-agi', "(Overall)", 100),
};

export default board;
