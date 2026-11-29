import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "riadmohamed42";
const SLUG = "toyvision";

const board: Leaderboard = {
  benchmark: "toyvision",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "toysvgRedrawFromPng": "Toysvg-redraw-from-png",
    "toysvgStructureQuestions": "Toysvg-structure-questions",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "toysvgRedrawFromPng": { task: "toysvg-redraw-from-png", scale: 100 },
      "toysvgStructureQuestions": { task: "toysvg-structure-questions", scale: 100 },
    }),
};
export default board;
