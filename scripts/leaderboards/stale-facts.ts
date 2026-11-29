// Stale Facts on Kaggle Benchmarks (harshsingh1708), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'stale-facts',
  url: 'https://www.kaggle.com/benchmarks/harshsingh1708/stale-facts',
  feed: kaggleFeed('harshsingh1708', 'stale-facts'),
  terms: KAGGLE_TERMS,
  parts: {
    current: "Current",
    historical: "Historical",
    presupposed: "Presupposed",
    abstain: "Abstain",
    control: "Control",
  },
  fetch: () => kaggleRows('harshsingh1708', 'stale-facts', "(Overall)", 100, {
    current: { task: "stale-current", scale: 100 },
    historical: { task: "stale-historical", scale: 100 },
    presupposed: { task: "stale-presupposed", scale: 100 },
    abstain: { task: "stale-abstain", scale: 100 },
    control: { task: "stale-control", scale: 100 },
  }),
};

export default board;
