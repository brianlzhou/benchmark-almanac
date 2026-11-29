import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "jonathanandrei";
const SLUG = "world-clock";

const board: Leaderboard = {
  benchmark: "world-clock",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "worldClockFromMemory": "World-clock-from-memory",
    "worldClockToolV2": "World-clock-tool-v2",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "worldClockFromMemory": { task: "world-clock-from-memory", scale: 100 },
      "worldClockToolV2": { task: "world-clock-tool-v2", scale: 100 },
    }),
};
export default board;
