import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "talhamehmood885";
const SLUG = "metacognition-evaluation";

const board: Leaderboard = {
  benchmark: "metacog-eval-awareness",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "metacogEvalMetacognitiveAwarenessBench": "MetaCog-Eval: Metacognitive Awareness Benchmark",
    "metacogEvalConfidenceCalibrationBenchm": "MetaCog-Eval: Confidence Calibration Benchmark",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "metacogEvalMetacognitiveAwarenessBench": { task: "MetaCog-Eval: Metacognitive Awareness Benchmark", scale: 100 },
      "metacogEvalConfidenceCalibrationBenchm": { task: "MetaCog-Eval: Confidence Calibration Benchmark", scale: 100 },
    }),
};
export default board;
