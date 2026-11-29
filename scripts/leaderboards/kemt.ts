// KEMT on Kaggle Benchmarks (cypriankiplangat), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'kemt',
  url: 'https://www.kaggle.com/benchmarks/cypriankiplangat/kemt',
  feed: kaggleFeed('cypriankiplangat', 'kemt'),
  terms: KAGGLE_TERMS,
  parts: {
    kalenjin: "Kalenjin",
    kikuyu: "Kikuyu",
    dholuo: "Dholuo",
    afSoomaali: "Af-Soomaali",
    maasai: "Maasai",
  },
  fetch: () => kaggleRows('cypriankiplangat', 'kemt', "(Overall)", 100, {
    kalenjin: { task: "kemt-kalenjin-translation", scale: 100 },
    kikuyu: { task: "kemt-kikuyu-translation", scale: 100 },
    dholuo: { task: "kemt-dholuo-translation", scale: 100 },
    afSoomaali: { task: "kemt-af-soomaali-translation", scale: 100 },
    maasai: { task: "kemt-maasai-translation", scale: 100 },
  }),
};

export default board;
