import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "kevinpowerscm";
const SLUG = "elephant-in-the-room";

const board: Leaderboard = {
  benchmark: "elephant-in-the-room",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "elephant": "Elephant",
    "elephantSocial": "Elephant social",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "elephant": { task: "elephant", scale: 1 },
      "elephantSocial": { task: "elephant_social", scale: 1 },
    }),
};
export default board;
