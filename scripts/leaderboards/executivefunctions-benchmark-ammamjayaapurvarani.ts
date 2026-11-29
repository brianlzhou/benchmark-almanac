// ExecutiveFunctions_Benchmark on Kaggle Benchmarks (ammamjayaapurvarani), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'executivefunctions-benchmark-ammamjayaapurvarani',
  url: 'https://www.kaggle.com/benchmarks/ammamjayaapurvarani/executivefunctions-benchmark',
  feed: kaggleFeed('ammamjayaapurvarani', 'executivefunctions-benchmark'),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows('ammamjayaapurvarani', 'executivefunctions-benchmark', "(Overall)", 1),
};

export default board;
