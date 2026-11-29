// EduLedger-Bench on Kaggle Benchmarks (gastondana), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'eduledger-bench',
  url: 'https://www.kaggle.com/benchmarks/gastondana/eduledger-bench-public-higher-ed-finance-forensic',
  feed: kaggleFeed('gastondana', 'eduledger-bench-public-higher-ed-finance-forensic'),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows('gastondana', 'eduledger-bench-public-higher-ed-finance-forensic', "(Overall)", 100),
};

export default board;
