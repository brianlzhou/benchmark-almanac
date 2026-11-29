// Metacognition Track on Kaggle Benchmarks (ianstudy), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'ianstudy-metacognition-track',
  url: 'https://www.kaggle.com/benchmarks/ianstudy/metacognition-track',
  feed: kaggleFeed('ianstudy', 'metacognition-track'),
  terms: KAGGLE_TERMS,
  parts: {
    feelingOfKnowing: "Feeling of knowing",
    metacognitiveControl: "Metacognitive control",
    judgmentOfLearning: "Judgment of learning",
    epistemicHumility: "Epistemic humility",
    epistemicRevision: "Epistemic revision",
    contaminationCanary: "Contamination canary",
    errorDetection: "Error detection",
    learningMonitoring: "Learning monitoring",
    retrospectiveCalibration: "Retrospective calibration",
  },
  fetch: () => kaggleRows('ianstudy', 'metacognition-track', "(Overall)", 100, {
    feelingOfKnowing: { task: "Feeling of Knowing", scale: 100 },
    metacognitiveControl: { task: "Metacognitive Control", scale: 100 },
    judgmentOfLearning: { task: "Judgment of Learning", scale: 100 },
    epistemicHumility: { task: "Epistemic Humility", scale: 100 },
    epistemicRevision: { task: "Epistemic Revision", scale: 100 },
    contaminationCanary: { task: "Contamination Canary", scale: 100 },
    errorDetection: { task: "Error Detection", scale: 100 },
    learningMonitoring: { task: "Learning Monitoring", scale: 100 },
    retrospectiveCalibration: { task: "Retrospective Calibration", scale: 100 },
  }),
};

export default board;
