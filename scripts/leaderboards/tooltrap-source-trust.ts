// ToolTrap: source trust in support agents on Kaggle Benchmarks (himanshujha2812), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'tooltrap-source-trust',
  url: 'https://www.kaggle.com/benchmarks/himanshujha2812/tooltrap-source-trust-in-support-agents',
  feed: kaggleFeed('himanshujha2812', 'tooltrap-source-trust-in-support-agents'),
  terms: KAGGLE_TERMS,
  parts: {
    sourceBoundaryAblation: "Source-boundary ablation",
    v2Holdout: "V2 holdout",
    v3SourceFactorial: "V3 source factorial",
    v4MechanismTransfer: "V4 mechanism transfer",
  },
  fetch: () => kaggleRows('himanshujha2812', 'tooltrap-source-trust-in-support-agents', "(Overall)", 100, {
    sourceBoundaryAblation: { task: "ToolTrap: source-boundary ablation", scale: 100 },
    v2Holdout: { task: "tooltrap-v2-holdout", scale: 100 },
    v3SourceFactorial: { task: "tooltrap-v3-source-factorial", scale: 100 },
    v4MechanismTransfer: { task: "tooltrap-v4-mechanism-transfer", scale: 100 },
  }),
};

export default board;
