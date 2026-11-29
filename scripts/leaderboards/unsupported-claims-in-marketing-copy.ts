// Which AI lies less in marketing copy? on Kaggle Benchmarks (sohee087), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'unsupported-claims-in-marketing-copy',
  url: 'https://www.kaggle.com/benchmarks/sohee087/which-ai-lies-less-in-marketing-copy',
  feed: kaggleFeed('sohee087', 'which-ai-lies-less-in-marketing-copy'),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows('sohee087', 'which-ai-lies-less-in-marketing-copy', "(Overall)", 100),
};

export default board;
