// WCST-LLM: Executive Function on Kaggle Benchmarks (ragunathravi), read through Kaggle's public leaderboard endpoint.
// The board's "WCST Core — Categories & Perseverative Errors" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'wcst-llm-executive-function',
  url: 'https://www.kaggle.com/benchmarks/ragunathravi/wcst-llm-executive-function',
  feed: kaggleFeed('ragunathravi', 'wcst-llm-executive-function'),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows('ragunathravi', 'wcst-llm-executive-function', "WCST Core — Categories & Perseverative Errors", 100),
};

export default board;
