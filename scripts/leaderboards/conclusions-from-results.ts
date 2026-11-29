import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "vmorozov";
const SLUG = "conclusions-from-results";

const board: Leaderboard = {
  benchmark: "conclusions-from-results",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "pubmedConclusions": "Pubmed conclusions",
    "pubmedCaseConclusions": "Pubmed case conclusions",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "pubmedConclusions": { task: "pubmed_conclusions", scale: 1 },
      "pubmedCaseConclusions": { task: "pubmed_case_conclusions", scale: 1 },
    }),
};
export default board;
