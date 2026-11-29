import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "murugesann";
const SLUG = "wordle-benchmark-combined";

const board: Leaderboard = {
  benchmark: "wordle-benchmark-combined",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "evaluateWordleSingleTurnV2": "Evaluate wordle single turn v2",
    "evaluateWordleMultiTurn": "Evaluate wordle multi turn",
    "evaluateCognitiveFlexibility": "Evaluate cognitive flexibility",
    "evaluateWordle6lSingleTurn": "evaluate wordle 6L single turn",
    "evaluate6lwordleMultiTurn": "evaluate 6Lwordle multi turn",
    "evaluate6lwordleCognitiveFlexibility": "evaluate 6Lwordle cognitive flexibility",
    "evaluateWordle6lSingleTurnLarger": "evaluate wordle 6L single turn larger",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "evaluateWordleSingleTurnV2": { task: "evaluate_wordle_single_turn_v2", scale: 1 },
      "evaluateWordleMultiTurn": { task: "evaluate_wordle_multi_turn", scale: 1 },
      "evaluateCognitiveFlexibility": { task: "evaluate_cognitive_flexibility", scale: 1 },
      "evaluateWordle6lSingleTurn": { task: "evaluate_wordle_6L_single_turn", scale: 1 },
      "evaluate6lwordleMultiTurn": { task: "evaluate_6Lwordle_multi_turn", scale: 1 },
      "evaluate6lwordleCognitiveFlexibility": { task: "evaluate_6Lwordle_cognitive_flexibility", scale: 1 },
      "evaluateWordle6lSingleTurnLarger": { task: "evaluate_wordle_6L_single_turn_larger", scale: 1 },
    }),
};
export default board;
