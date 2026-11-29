// VeriBench: Can LLMs Design Hardware? on Kaggle Benchmarks (hagenwilliams), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'veribench-verilog',
  url: 'https://www.kaggle.com/benchmarks/hagenwilliams/veribench-can-llms-design-hardware',
  feed: kaggleFeed('hagenwilliams', 'veribench-can-llms-design-hardware'),
  terms: KAGGLE_TERMS,
  parts: {
    specToRtl: "Spec to RTL",
    bugFix: "Bug fix",
    hard: "Hard",
  },
  fetch: () => kaggleRows('hagenwilliams', 'veribench-can-llms-design-hardware', "(Overall)", 100, {
    specToRtl: { task: "verilog_spec_to_rtl", scale: 100 },
    bugFix: { task: "verilog_bug_fix", scale: 100 },
    hard: { task: "verilog_hard", scale: 100 },
  }),
};

export default board;
