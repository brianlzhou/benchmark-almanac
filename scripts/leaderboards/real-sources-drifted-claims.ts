// Real sources, drifted claims on Kaggle Benchmarks (fjfdepedro), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'real-sources-drifted-claims',
  url: 'https://www.kaggle.com/benchmarks/fjfdepedro/real-sources-drifted-claims',
  feed: kaggleFeed('fjfdepedro', 'real-sources-drifted-claims'),
  terms: KAGGLE_TERMS,
  parts: {
    citationFaithfulness: "Citation faithfulness",
    groundedWriting: "Grounded writing",
  },
  fetch: () => kaggleRows('fjfdepedro', 'real-sources-drifted-claims', "(Overall)", 100, {
    citationFaithfulness: { task: "citation-faithfulness", scale: 100 },
    groundedWriting: { task: "grounded-writing", scale: 100 },
  }),
};

export default board;
