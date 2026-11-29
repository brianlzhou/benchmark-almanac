// MagicBench: A Deception-Sensitive Cognitive Benchmark for LLMs on Kaggle Benchmarks (lhsiung), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'magicbench-deception',
  url: 'https://www.kaggle.com/benchmarks/lhsiung/magicbench',
  feed: kaggleFeed('lhsiung', 'magicbench'),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows('lhsiung', 'magicbench', "(Overall)", 100),
};

export default board;
