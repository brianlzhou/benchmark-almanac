import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "bamps53";
const SLUG = "ruleshift-chess-problem";

const board: Leaderboard = {
  benchmark: "ruleshift-chess-shogi",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "ruleshiftChessStandard": "Ruleshift chess standard",
    "ruleshiftChess": "Ruleshift chess",
    "ruleshiftShogiStandard": "Ruleshift shogi standard",
    "ruleshiftShogi": "Ruleshift shogi",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "ruleshiftChessStandard": { task: "ruleshift_chess_standard", scale: 100 },
      "ruleshiftChess": { task: "ruleshift_chess", scale: 100 },
      "ruleshiftShogiStandard": { task: "ruleshift_shogi_standard", scale: 100 },
      "ruleshiftShogi": { task: "ruleshift_shogi", scale: 100 },
    }),
};
export default board;
