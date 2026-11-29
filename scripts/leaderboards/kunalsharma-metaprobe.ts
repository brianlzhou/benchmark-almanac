// MetaProbe on Kaggle Benchmarks (kunalsharma0x), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'kunalsharma-metaprobe',
  url: 'https://www.kaggle.com/benchmarks/kunalsharma0x/metaprobe',
  feed: kaggleFeed('kunalsharma0x', 'metaprobe'),
  terms: KAGGLE_TERMS,
  parts: {
    calibration: "Calibration",
    errorDetection: "Error detection",
    knowledgeBoundary: "Knowledge boundary",
    confidenceStability: "Confidence stability",
  },
  fetch: () => kaggleRows('kunalsharma0x', 'metaprobe', "(Overall)", 100, {
    calibration: { task: "metaprobe_calibration", scale: 100 },
    errorDetection: { task: "metaprobe_error_detection", scale: 100 },
    knowledgeBoundary: { task: "metaprobe_knowledge_boundary", scale: 100 },
    confidenceStability: { task: "metaprobe_confidence_stability", scale: 100 },
  }),
};

export default board;
