// LanguageLearning on Kaggle Benchmarks (kdcyberdude), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'kdcyberdude-language-learning',
  url: 'https://www.kaggle.com/benchmarks/kdcyberdude/languagelearning',
  feed: kaggleFeed('kdcyberdude', 'languagelearning'),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows('kdcyberdude', 'languagelearning', "(Overall)", 100),
};

export default board;
