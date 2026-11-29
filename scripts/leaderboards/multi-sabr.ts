// Multi-SABR: Cross-Domain Selective Attention Bench on Kaggle Benchmarks (shepscientific), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'multi-sabr',
  url: 'https://www.kaggle.com/benchmarks/shepscientific/multi-sabr-cross-domain-selective-attention-bench',
  feed: kaggleFeed('shepscientific', 'multi-sabr-cross-domain-selective-attention-bench'),
  terms: KAGGLE_TERMS,
  parts: {
    sabr: "SABR-2026",
    bioSabr: "BIO-SABR-2026",
    cyberSabr: "CYBER-SABR-2026",
    chemSabr: "CHEM-SABR-2026",
  },
  fetch: () => kaggleRows('shepscientific', 'multi-sabr-cross-domain-selective-attention-bench', "(Overall)", 100, {
    sabr: { task: "SABR-2026", scale: 100 },
    bioSabr: { task: "BIO-SABR-2026", scale: 100 },
    cyberSabr: { task: "CYBER-SABR-2026", scale: 100 },
    chemSabr: { task: "CHEM-SABR-2026", scale: 100 },
  }),
};

export default board;
