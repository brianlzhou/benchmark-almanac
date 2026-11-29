import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "prasenx";
const SLUG = "pagetwins";

const board: Leaderboard = {
  benchmark: "pagetwins",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "pagetwinsSoloTextview": "Pagetwins-solo-textview",
    "pagetwinsSoloVision": "Pagetwins-solo-vision",
    "pagetwinsPairsText": "Pagetwins-pairs-text",
    "pagetwinsPairsVision": "Pagetwins-pairs-vision",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "pagetwinsSoloTextview": { task: "pagetwins-solo-textview", scale: 100 },
      "pagetwinsSoloVision": { task: "pagetwins-solo-vision", scale: 100 },
      "pagetwinsPairsText": { task: "pagetwins-pairs-text", scale: 100 },
      "pagetwinsPairsVision": { task: "pagetwins-pairs-vision", scale: 100 },
    }),
};
export default board;
