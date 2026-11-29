import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "blakechiang";
const SLUG = "social-challenge";

const board: Leaderboard = {
  benchmark: "spirit-social-cognition",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows(OWNER, SLUG, "(Overall)", 1),
};
export default board;
