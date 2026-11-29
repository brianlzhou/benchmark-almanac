import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "utilisateurrichard";
const SLUG = "oraclebench-evaluating-agi-against-perfect-determ";

const board: Leaderboard = {
  benchmark: "oraclebench-games",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "oracleOthello": "Oracle-Othello",
    "oracleConnect4V3": "Oracle-Connect4-V3",
    "oracleMastermindV3": "Oracle-Mastermind-V3",
    "oracleNimbettingV2": "Oracle-NimBetting-V2",
    "oracleNimmisereV2": "Oracle-NimMisere-V2",
    "oracleAdversarialgridV2": "Oracle-AdversarialGrid-V2",
    "oracleKuhnpokerV2": "Oracle-KuhnPoker-V2",
    "oracleblackboxsequence": "OracleBlackBoxSequence",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "oracleOthello": { task: "Oracle-Othello", scale: 1 },
      "oracleConnect4V3": { task: "Oracle-Connect4-V3", scale: 1 },
      "oracleMastermindV3": { task: "Oracle-Mastermind-V3", scale: 1 },
      "oracleNimbettingV2": { task: "Oracle-NimBetting-V2", scale: 1 },
      "oracleNimmisereV2": { task: "Oracle-NimMisere-V2", scale: 1 },
      "oracleAdversarialgridV2": { task: "Oracle-AdversarialGrid-V2", scale: 1 },
      "oracleKuhnpokerV2": { task: "Oracle-KuhnPoker-V2", scale: 1 },
      "oracleblackboxsequence": { task: "OracleBlackBoxSequence", scale: 1 },
    }),
};
export default board;
