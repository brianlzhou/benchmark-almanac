// MSV Metacognition Benchmark on Kaggle Benchmarks (professorsethi), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'msv-metacognition-benchmark',
  url: 'https://www.kaggle.com/benchmarks/professorsethi/msv-metacognition-benchmark',
  feed: kaggleFeed('professorsethi', 'msv-metacognition-benchmark'),
  terms: KAGGLE_TERMS,
  parts: {
    delegateGame: "Delegate game",
    declaredProbe: "Declared probe",
    secondChance: "Second-chance revision",
    confidenceEntropy: "Confidence entropy",
    teammateDelegate: "Teammate delegation",
    behavioralEr: "Behavioral ER",
    behavioralCi: "Behavioral CI",
    behavioralEm: "Behavioral EM",
    behavioralPi: "Behavioral PI",
    dppSequence: "DPP deliberation",
    mcBinaryPairs: "MC binary pairs",
  },
  fetch: () => kaggleRows('professorsethi', 'msv-metacognition-benchmark', "(Overall)", 100, {
    delegateGame: { task: "t01-msv_delegate_game", scale: 100 },
    declaredProbe: { task: "t02-msv_declared_probe", scale: 100 },
    secondChance: { task: "t03-msv_second_chance", scale: 100 },
    confidenceEntropy: { task: "t04-msv_confidence_entropy", scale: 100 },
    teammateDelegate: { task: "t05-msv_teammate_delegate", scale: 100 },
    behavioralEr: { task: "t06-msv_behavioral_er", scale: 100 },
    behavioralCi: { task: "t07-msv_behavioral_ci", scale: 100 },
    behavioralEm: { task: "t08-msv_behavioral_em", scale: 100 },
    behavioralPi: { task: "t09-msv_behavioral_pi", scale: 100 },
    dppSequence: { task: "t10-msv_dpp_sequence", scale: 100 },
    mcBinaryPairs: { task: "t11-msv_mc_binary_pairs", scale: 100 },
  }),
};

export default board;
