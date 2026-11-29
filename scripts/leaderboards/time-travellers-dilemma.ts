import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "tiffafoster";
const SLUG = "time-travellers-dilemma";

const board: Leaderboard = {
  benchmark: "time-travellers-dilemma",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows(OWNER, SLUG, "(Overall)", 1),
};
export default board;
