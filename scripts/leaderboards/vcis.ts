// VCIS (Kaggle Benchmarks, by fahmiagungmaulana): read through the helper in kaggle-game-arena.ts, Kaggle's documented
// public leaderboard endpoint. The headline is the board's "(Overall)" column, a fraction shown here as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRowsWithBounds } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'vcis',
  url: 'https://www.kaggle.com/benchmarks/fahmiagungmaulana/vcis',
  feed: kaggleFeed('fahmiagungmaulana', 'vcis'),
  terms: KAGGLE_TERMS,
  parts: {
    "planVerification": "Overall plan verification",
    "stepLevelError": "Step-level error diagnosis",
    "spatialGrounding": "Spatial grounding verification",
  },
  fetch: () => kaggleRowsWithBounds('fahmiagungmaulana', 'vcis', "(Overall)", 100, {
    "planVerification": { task: "VCIS-Task-1: Overall Plan Verification", scale: 100 },
    "stepLevelError": { task: "VCIS-Task-3: Step-Level Error Diagnosis", scale: 100 },
    "spatialGrounding": { task: "VCIS-Task-2: Spatial Grounding Verification", scale: 100 },
  }),
};
export default board;
