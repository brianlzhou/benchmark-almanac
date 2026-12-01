// Appen MedTerm-90 on Kaggle Benchmarks, read through Kaggle's public leaderboard endpoint.
// The "(Overall)" task equals MedTerm-90 Recall as a fraction, scaled to a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'medterm-90',
  url: 'https://www.kaggle.com/benchmarks/appen/medterm-90',
  feed: kaggleFeed('appen', 'medterm-90'),
  terms: KAGGLE_TERMS,
  aliases: {
    'Nemotron 3.5 Transcribe': 'nemotron-3-5-transcribe-30b-a4b',
  },
  fetch: () => kaggleRows('appen', 'medterm-90', '(Overall)', 100),
};

export default board;
