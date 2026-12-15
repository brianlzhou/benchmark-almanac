// Numeric Grounding (Kaggle Benchmarks, by alanfinney): read through the helper in kaggle-game-arena.ts, Kaggle's documented
// public leaderboard endpoint. The headline is the board's "(Overall)" column.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRowsWithBounds } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'numeric-grounding',
  url: 'https://www.kaggle.com/benchmarks/alanfinney/numeric-grounding',
  feed: kaggleFeed('alanfinney', 'numeric-grounding'),
  terms: KAGGLE_TERMS,
  parts: {
    "lookup": "Lookup",
    "abstain": "Abstention",
    "distractor": "Distractor",
    "multistep": "Multistep",
    "units": "Units",
    "hard": "Hard",
  },
  fetch: () => kaggleRowsWithBounds('alanfinney', 'numeric-grounding', "(Overall)", 1, {
    "lookup": { task: "ng-lookup", scale: 1 },
    "abstain": { task: "ng-abstain", scale: 1 },
    "distractor": { task: "ng-distractor", scale: 1 },
    "multistep": { task: "ng-multistep", scale: 1 },
    "units": { task: "ng-units", scale: 1 },
    "hard": { task: "ng-hard", scale: 1 },
  }),
};
export default board;
