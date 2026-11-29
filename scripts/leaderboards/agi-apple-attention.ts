// AGI Apple Benchmark on Kaggle Benchmarks (thegrey), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'agi-apple-attention',
  url: 'https://www.kaggle.com/benchmarks/thegrey/agi-apple-benchmark',
  feed: kaggleFeed('thegrey', 'agi-apple-benchmark'),
  terms: KAGGLE_TERMS,
  parts: {
    task1: "Task 1",
    task2: "Task 2",
    task3: "Task 3",
  },
  fetch: () => kaggleRows('thegrey', 'agi-apple-benchmark', "(Overall)", 100, {
    task1: { task: "agi_attention_diagnostic_v2_task1", scale: 100 },
    task2: { task: "agi_attention_diagnostic_v2_task2", scale: 100 },
    task3: { task: "agi_attention_diagnostic_v2_task3", scale: 100 },
  }),
};

export default board;
