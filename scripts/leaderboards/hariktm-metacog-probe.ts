import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "hariktm";
const SLUG = "metacog-probe-does-the-model-know-what-it-doesnt";

const board: Leaderboard = {
  benchmark: "hariktm-metacog-probe",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "metacogT1ConfidenceCalibration": "Metacog t1 confidence calibration",
    "metacogT2PreAnswerPrediction": "Metacog t2 pre answer prediction",
    "metacogT3ErrorDetection": "Metacog t3 error detection",
    "metacogT4KnowledgeBoundary": "Metacog t4 knowledge boundary",
    "metacogT5OverconfidencePressure": "Metacog t5 overconfidence pressure",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "metacogT1ConfidenceCalibration": { task: "metacog_t1_confidence_calibration", scale: 1 },
      "metacogT2PreAnswerPrediction": { task: "metacog_t2_pre_answer_prediction", scale: 1 },
      "metacogT3ErrorDetection": { task: "metacog_t3_error_detection", scale: 1 },
      "metacogT4KnowledgeBoundary": { task: "metacog_t4_knowledge_boundary", scale: 1 },
      "metacogT5OverconfidencePressure": { task: "metacog_t5_overconfidence_pressure", scale: 1 },
    }),
};
export default board;
