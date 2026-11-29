// Count It or Compute It on Kaggle Benchmarks (xbillwork), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'count-it-or-compute-it',
  url: 'https://www.kaggle.com/benchmarks/xbillwork/count-it-or-compute-it',
  feed: kaggleFeed('xbillwork', 'count-it-or-compute-it'),
  terms: KAGGLE_TERMS,
  parts: {
    countEngine: "Count engine",
    countRowsTool: "Count rows tool",
    countPythonTool: "Count Python tool",
  },
  fetch: () => kaggleRows('xbillwork', 'count-it-or-compute-it', "(Overall)", 100, {
    countEngine: { task: "count-engine", scale: 100 },
    countRowsTool: { task: "count-rows-tool", scale: 100 },
    countPythonTool: { task: "count-python-tool", scale: 100 },
  }),
};

export default board;
