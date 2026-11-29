import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "sarvarnadaf";
const SLUG = "the-judgment-benchmark";

const board: Leaderboard = {
  benchmark: "the-judgment-benchmark",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "overall": "(Overall)",
    "blastRadius": "Blast radius",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "judgment", 100, {
      "overall": { task: "(Overall)", scale: 100 },
      "blastRadius": { task: "blast_radius", scale: 100 },
    }),
};
export default board;
