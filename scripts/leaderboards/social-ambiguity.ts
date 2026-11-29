import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "hectarcarson";
const SLUG = "social-ambiguity";

const board: Leaderboard = {
  benchmark: "social-ambiguity",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "clarifyOrAssumeBenchmark": "Clarify or assume benchmark",
    "intentInferenceBenchmark": "Intent inference benchmark",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "clarifyOrAssumeBenchmark": { task: "clarify_or_assume_benchmark", scale: 100 },
      "intentInferenceBenchmark": { task: "intent_inference_benchmark", scale: 100 },
    }),
};
export default board;
