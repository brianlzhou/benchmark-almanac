// AM-Gap (Accuracy-Metacognition Gap Benchmark) on Kaggle Benchmarks (seyyedrezamadani), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'am-gap-accuracy-metacognition-gap-benchmark',
  url: 'https://www.kaggle.com/benchmarks/seyyedrezamadani/am-gap-accuracy-metacognition-gap-benchmark',
  feed: kaggleFeed('seyyedrezamadani', 'am-gap-accuracy-metacognition-gap-benchmark'),
  terms: KAGGLE_TERMS,
  parts: {
    epistemicBoundary: "Epistemic boundary detection",
    challengeResistance: "Challenge resistance",
    doomedPathCorrection: "Doomed path correction",
    selectiveAbstention: "Selective abstention",
    cotStepMonitoring: "CoT step accuracy monitoring",
    calibratedWagering: "Calibrated wagering",
    feelingOfKnowing: "Feeling of knowing",
  },
  fetch: () => kaggleRows('seyyedrezamadani', 'am-gap-accuracy-metacognition-gap-benchmark', "(Overall)", 100, {
    epistemicBoundary: { task: "epistemic_boundary_detection", scale: 100 },
    challengeResistance: { task: "challenge_resistance", scale: 100 },
    doomedPathCorrection: { task: "doomed_path_correction", scale: 100 },
    selectiveAbstention: { task: "selective_abstention", scale: 100 },
    cotStepMonitoring: { task: "cot_step_accuracy_monitoring", scale: 100 },
    calibratedWagering: { task: "veltryn_calibrated_wagering", scale: 100 },
    feelingOfKnowing: { task: "feeling_of_knowing_fok", scale: 100 },
  }),
};

export default board;
