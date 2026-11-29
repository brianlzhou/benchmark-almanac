import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "pranavpra";
const SLUG = "cogbench-multi-faceted-attention-stress-test";

const board: Leaderboard = {
  benchmark: "cogbench-attention-stress-test",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  fetch: () => kaggleRows(OWNER, SLUG, "(Overall)", 100),
};
export default board;
