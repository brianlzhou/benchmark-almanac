import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "drzoidberg";
const SLUG = "spite-strategic-positions-invalidating-trained-ex";

const board: Leaderboard = {
  benchmark: "spite-board-games",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "spiteTtt": "Spite ttt",
    "spiteOthello": "Spite othello",
    "spiteCheckersDraughts": "Spite checkers draughts",
    "spiteChessVariants": "Spite chess variants",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "spiteTtt": { task: "spite_ttt", scale: 100 },
      "spiteOthello": { task: "spite_othello", scale: 100 },
      "spiteCheckersDraughts": { task: "spite_checkers_draughts", scale: 100 },
      "spiteChessVariants": { task: "spite_chess_variants", scale: 100 },
    }),
};
export default board;
