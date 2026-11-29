import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "seowoohyeon";
const SLUG = "learning-benchmark";

const board: Leaderboard = {
  benchmark: "seowoohyeon-learning-benchmark",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "learningBenchmarkDelayedRetention10Ite": "Learning Benchmark: Delayed Retention (10 items, score out of 10)",
    "narrativeLearningBenchmarkAdaptationFi": "Narrative Learning Benchmark: Adaptation Fixed (10 items, score out of 10)",
    "extendedLearningInterferenceResistance": "Extended Learning: Interference Resistance (10 items, score out of 10)",
    "learningBenchmarkAdaptation10ItemsScor": "Learning Benchmark: Adaptation (10 items, score out of 10)",
    "extendedLearningSampleEfficiency20Item": "Extended Learning: Sample Efficiency (20 items, weighted score out of 10)",
    "extendedLearningTransferLearning10Item": "Extended Learning: Transfer Learning (10 items, score out of 10)",
    "learningBenchmarkAcquisition10ItemsSco": "Learning Benchmark: Acquisition (10 items, score out of 10)",
    "narrativeLearningBenchmarkAcquisitionF": "Narrative Learning Benchmark: Acquisition Fixed (20 items, indirect inference, score out of 10)",
    "narrativeLearningBenchmarkRetentionFix": "Narrative Learning Benchmark: Retention Fixed (10 items, score out of 10)",
    "stochasticOperatorReasoning": "Stochastic operator reasoning",
    "stochasticStateTransitionReasoning": "Stochastic state transition reasoning",
    "stochasticGameTheory": "Stochastic game theory",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "learningBenchmarkDelayedRetention10Ite": { task: "Learning Benchmark - Delayed Retention (10 items, score out of 10)", scale: 1 },
      "narrativeLearningBenchmarkAdaptationFi": { task: "Narrative Learning Benchmark - Adaptation Fixed (10 items, score out of 10)", scale: 1 },
      "extendedLearningInterferenceResistance": { task: "Extended Learning - Interference Resistance (10 items, score out of 10)", scale: 1 },
      "learningBenchmarkAdaptation10ItemsScor": { task: "Learning Benchmark - Adaptation (10 items, score out of 10)", scale: 1 },
      "extendedLearningSampleEfficiency20Item": { task: "Extended Learning - Sample Efficiency (20 items, weighted score out of 10)", scale: 1 },
      "extendedLearningTransferLearning10Item": { task: "Extended Learning - Transfer Learning (10 items, score out of 10)", scale: 1 },
      "learningBenchmarkAcquisition10ItemsSco": { task: "Learning Benchmark - Acquisition (10 items, score out of 10)", scale: 1 },
      "narrativeLearningBenchmarkAcquisitionF": { task: "Narrative Learning Benchmark - Acquisition Fixed (20 items, indirect inference, score out of 10)", scale: 1 },
      "narrativeLearningBenchmarkRetentionFix": { task: "Narrative Learning Benchmark - Retention Fixed (10 items, score out of 10)", scale: 1 },
      "stochasticOperatorReasoning": { task: "stochastic_operator_reasoning", scale: 1 },
      "stochasticStateTransitionReasoning": { task: "stochastic_state_transition_reasoning", scale: 1 },
      "stochasticGameTheory": { task: "stochastic_game_theory", scale: 1 },
    }),
};
export default board;
