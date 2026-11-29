import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "devalandmarketing";
const SLUG = "negative-from-a-partial-read";

const board: Leaderboard = {
  benchmark: "negative-from-a-partial-read",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "negativeFromAPartialRead": "Negative from a partial read",
    "negativeFromAPartialReadUnprompted": "Negative from a partial read, unprompted",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "negativeFromAPartialRead": { task: "Negative from a partial read", scale: 100 },
      "negativeFromAPartialReadUnprompted": { task: "Negative from a partial read, unprompted", scale: 100 },
    }),
};
export default board;
