// Reasoning Dial (Kaggle Benchmarks, by abeeralodhi): read through the helper in kaggle-game-arena.ts, Kaggle's documented
// public leaderboard endpoint. The headline is the board's "(Overall)" column, a fraction shown here as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRowsWithBounds } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'reasoning-dial',
  url: 'https://www.kaggle.com/benchmarks/abeeralodhi/reasoning-dial',
  feed: kaggleFeed('abeeralodhi', 'reasoning-dial'),
  terms: KAGGLE_TERMS,
  parts: {
    "dialNoneEffort": "None reasoning effort",
    "dialLowEffort": "Low reasoning effort",
    "dialMediumEffort": "Medium reasoning effort",
    "dialHighEffort": "High reasoning effort",
  },
  fetch: () => kaggleRowsWithBounds('abeeralodhi', 'reasoning-dial', "(Overall)", 100, {
    "dialNoneEffort": { task: "dial-none", scale: 100 },
    "dialLowEffort": { task: "dial-low", scale: 100 },
    "dialMediumEffort": { task: "dial-medium", scale: 100 },
    "dialHighEffort": { task: "dial-high", scale: 100 },
  }),
};
export default board;
