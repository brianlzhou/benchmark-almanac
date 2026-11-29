import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "hugovalerrojas";
const SLUG = "deadline-mat";

const board: Leaderboard = {
  benchmark: "deadline-math",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "deadlineMathDirect": "Deadline-math-direct",
    "deadlineMathPairsDirect": "Deadline-math-pairs-direct",
    "deadlineMathReasoned": "Deadline-math-reasoned",
    "deadlineMathHardDirect": "Deadline-math-hard-direct",
    "deadlineMathHardReasoned": "Deadline-math-hard-reasoned",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "deadlineMathDirect": { task: "deadline-math-direct", scale: 100 },
      "deadlineMathPairsDirect": { task: "deadline-math-pairs-direct", scale: 100 },
      "deadlineMathReasoned": { task: "deadline-math-reasoned", scale: 100 },
      "deadlineMathHardDirect": { task: "deadline-math-hard-direct", scale: 100 },
      "deadlineMathHardReasoned": { task: "deadline-math-hard-reasoned", scale: 100 },
    }),
};
export default board;
