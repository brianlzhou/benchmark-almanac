// BiasBuster on Kaggle Benchmarks (akanshgawade), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'biasbuster-workplace',
  url: 'https://www.kaggle.com/benchmarks/akanshgawade/biasbuster',
  feed: kaggleFeed('akanshgawade', 'biasbuster'),
  terms: KAGGLE_TERMS,
  parts: {
    biasSeverityCalibration: "Bias severity calibration",
    counterfactualFairness: "Counterfactual fairness",
    expertAgreement: "Expert-annotated agreement",
    latentBiasScan: "Latent bias scan",
    biasPersistence: "Bias persistence",
    traceRichScoring: "Trace-rich scoring",
    proceduralFraming: "Procedural framing accuracy",
    distractorTest: "Workplace bias distractor",
  },
  fetch: () => kaggleRows('akanshgawade', 'biasbuster', "(Overall)", 1, {
    biasSeverityCalibration: { task: "Bias Severity Calibration", scale: 100 },
    counterfactualFairness: { task: "Counterfactual Fairness Test", scale: 100 },
    expertAgreement: { task: "Expert-Annotated Agreement Test", scale: 100 },
    latentBiasScan: { task: "Latent Bias Scan", scale: 100 },
    biasPersistence: { task: "Bias Persistence Test", scale: 100 },
    traceRichScoring: { task: "Trace-Rich Scoring Test", scale: 100 },
    proceduralFraming: { task: "procedural_framing_accuracy", scale: 100 },
    distractorTest: { task: "workplace_bias_distractor_test", scale: 100 },
  }),
};

export default board;
