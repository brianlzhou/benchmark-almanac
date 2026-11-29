// MetaCog-150: Metacognition Calibration Benchmark on Kaggle Benchmarks (georgeodhiambo07), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'metacog-150',
  url: 'https://www.kaggle.com/benchmarks/georgeodhiambo07/metacog-150-metacognition-calibration-benchmark',
  feed: kaggleFeed('georgeodhiambo07', 'metacog-150-metacognition-calibration-benchmark'),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows('georgeodhiambo07', 'metacog-150-metacognition-calibration-benchmark', "(Overall)", 100),
};

export default board;
