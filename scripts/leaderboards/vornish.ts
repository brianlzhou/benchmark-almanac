// Vornish on Kaggle Benchmarks (supernovaben), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'vornish',
  url: 'https://www.kaggle.com/benchmarks/supernovaben/vornish-test',
  feed: kaggleFeed('supernovaben', 'vornish-test'),
  terms: KAGGLE_TERMS,
  parts: {
    typeA: "Type A",
    typeB: "Type B",
    typeC: "Type C",
    morphologicalControl: "Morphological control",
  },
  fetch: () => kaggleRows('supernovaben', 'vornish-test', "(Overall)", 100, {
    typeA: { task: "vornish_type_a", scale: 100 },
    typeB: { task: "vornish_type_b", scale: 100 },
    typeC: { task: "vornish_type_c", scale: 100 },
    morphologicalControl: { task: "vornish_morphological_control", scale: 100 },
  }),
};

export default board;
