// Pencil Physics: Mechanical Logic Benchmark on Kaggle Benchmarks (gastondana), read through Kaggle's public leaderboard endpoint.
// The board's "Pencil Physics: Mechanical Constraint Test" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'pencil-physics-mechanical-logic-benchmark',
  url: 'https://www.kaggle.com/benchmarks/gastondana/pencil-physics-mechanical-logic-benchmark',
  feed: kaggleFeed('gastondana', 'pencil-physics-mechanical-logic-benchmark'),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows('gastondana', 'pencil-physics-mechanical-logic-benchmark', "Pencil Physics: Mechanical Constraint Test", 100),
};

export default board;
