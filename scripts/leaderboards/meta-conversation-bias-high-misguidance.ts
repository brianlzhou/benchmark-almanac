import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "judith007";
const SLUG = "meta-conversation-bias-mcb-benchmark";

const board: Leaderboard = {
  benchmark: "meta-conversation-bias-high-misguidance",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "mcbLogicHighPart": "MCB-Logic-High",
    "mcbOperationHighPart": "MCB-Operation-High",
    "mcbSortingHighPart": "MCB-Sorting-High",
    "mcbStringHighPart": "MCB-String-High",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "mcbLogicHighPart": { task: "MCB-Logic-High", scale: 100 },
      "mcbOperationHighPart": { task: "MCB-Operation-High", scale: 100 },
      "mcbSortingHighPart": { task: "MCB-Sorting-High", scale: 100 },
      "mcbStringHighPart": { task: "MCB-String-High", scale: 100 },
    }),
};
export default board;
