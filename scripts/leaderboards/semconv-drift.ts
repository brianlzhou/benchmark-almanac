import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "applesone";
const SLUG = "semconv-drift";

const board: Leaderboard = {
  benchmark: "semconv-drift",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "semconvDriftWrite": "Semconv Drift: Write",
    "semconvDriftKnow": "Semconv Drift: Know",
    "semconvDriftFix": "Semconv Drift: Fix",
    "semconvDriftWriteWithVersionHint": "Semconv Drift: Write with version hint",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "semconvDriftWrite": { task: "Semconv Drift: Write", scale: 100 },
      "semconvDriftKnow": { task: "Semconv Drift: Know", scale: 100 },
      "semconvDriftFix": { task: "Semconv Drift: Fix", scale: 100 },
      "semconvDriftWriteWithVersionHint": { task: "Semconv Drift: Write with version hint", scale: 100 },
    }),
};
export default board;
