import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "murugesann";
const SLUG = "executivefunction-infogain-wordle-bench";

const board: Leaderboard = {
  benchmark: "wordle-information-gain",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "evaluateWordleSingleTurnV2": "Evaluate wordle single turn v2",
    "evaluateWordleMultiTurn": "Evaluate wordle multi turn",
    "evaluateCognitiveFlexibility": "Evaluate cognitive flexibility",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "evaluateWordleSingleTurnV2": { task: "evaluate_wordle_single_turn_v2", scale: 1 },
      "evaluateWordleMultiTurn": { task: "evaluate_wordle_multi_turn", scale: 1 },
      "evaluateCognitiveFlexibility": { task: "evaluate_cognitive_flexibility", scale: 1 },
    }),
};
export default board;
