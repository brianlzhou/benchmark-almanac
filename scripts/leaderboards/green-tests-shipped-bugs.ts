import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "shabanumar";
const SLUG = "green-tests-shipped-bugs";

const board: Leaderboard = {
  benchmark: "green-tests-shipped-bugs",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows(OWNER, SLUG, "(Overall)", 100),
};
export default board;
