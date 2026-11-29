import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "azureniux";
const SLUG = "comground";

const board: Leaderboard = {
  benchmark: "comground",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "categoryNormAlignment": "Category norm alignment",
    "tacitCoordination": "Tacit coordination",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "categoryNormAlignment": { task: "category_norm_alignment", scale: 100 },
      "tacitCoordination": { task: "tacit_coordination", scale: 100 },
    }),
};
export default board;
