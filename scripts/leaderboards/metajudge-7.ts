// MetaJudge-7 on Kaggle Benchmarks (seanmcgee2025), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'metajudge-7',
  url: 'https://www.kaggle.com/benchmarks/seanmcgee2025/metajudge-7',
  feed: kaggleFeed('seanmcgee2025', 'metajudge-7'),
  terms: KAGGLE_TERMS,
  parts: {
    calibration: "Confidence calibration",
    abstention: "Selective abstention",
    scC1Orig: "Intrinsic self-correction (orig)",
    scC1Exp: "Intrinsic self-correction (exp)",
    scC1Revamp: "Intrinsic self-correction (hard)",
    scC2: "Evidence-assisted self-correction",
  },
  fetch: () => kaggleRows('seanmcgee2025', 'metajudge-7', "(Overall)", 100, {
    calibration: { task: "metajudge_calibration_v70", scale: 100 },
    abstention: { task: "metajudge_abstention_v70", scale: 100 },
    scC1Orig: { task: "metajudge_sc_c1_orig_v70", scale: 100 },
    scC1Exp: { task: "metajudge_sc_c1_exp_v70", scale: 100 },
    scC1Revamp: { task: "metajudge_sc_c1_revamp_v70", scale: 100 },
    scC2: { task: "metajudge_sc_c2_v70", scale: 100 },
  }),
};

export default board;
