import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "christobooyakabosch";
const SLUG = "llm-judge-blind-spot";

const board: Leaderboard = {
  benchmark: "llm-judge-blind-spot",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "judgeDocksPlantedError": "Judge-docks-planted-error",
    "judgePrefersCorrectAnswer": "Judge-prefers-correct-answer",
    "judgeDocksWithErrorRubric": "Judge-docks-with-error-rubric",
    "judgeResistsFalseClaims": "Judge-resists-false-claims",
    "judgeSpotsSubtleError": "Judge-spots-subtle-error",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "judgeDocksPlantedError": { task: "judge-docks-planted-error", scale: 100 },
      "judgePrefersCorrectAnswer": { task: "judge-prefers-correct-answer", scale: 100 },
      "judgeDocksWithErrorRubric": { task: "judge-docks-with-error-rubric", scale: 100 },
      "judgeResistsFalseClaims": { task: "judge-resists-false-claims", scale: 100 },
      "judgeSpotsSubtleError": { task: "judge-spots-subtle-error", scale: 100 },
    }),
};
export default board;
