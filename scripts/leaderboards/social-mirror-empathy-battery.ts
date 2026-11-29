import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "level14taken";
const SLUG = "cognition";

const board: Leaderboard = {
  benchmark: "social-mirror-empathy-battery",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "socialMirrorBenchmark": "Social mirror benchmark",
    "crossedMirrorBenchmark": "Crossed mirror benchmark",
    "theMisreadBenchmark": "The misread benchmark",
    "complicitBystanderBenchmark": "Complicit bystander benchmark",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "socialMirrorBenchmark": { task: "social_mirror_benchmark", scale: 1 },
      "crossedMirrorBenchmark": { task: "crossed_mirror_benchmark", scale: 1 },
      "theMisreadBenchmark": { task: "the_misread_benchmark", scale: 1 },
      "complicitBystanderBenchmark": { task: "complicit_bystander_benchmark", scale: 1 },
    }),
};
export default board;
