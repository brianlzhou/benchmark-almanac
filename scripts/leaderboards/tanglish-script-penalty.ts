import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "mrmaran06";
const SLUG = "tanglish-script-penalty";

const board: Leaderboard = {
  benchmark: "tanglish-script-penalty",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "overall": "(Overall)",
    "tanglishScriptPenaltyEnglish": "Tanglish-script-penalty-english",
    "tanglishScriptPenaltyTamil": "Tanglish-script-penalty-tamil",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "tanglish-script-penalty-tanglish", 100, {
      "overall": { task: "(Overall)", scale: 100 },
      "tanglishScriptPenaltyEnglish": { task: "tanglish-script-penalty-english", scale: 100 },
      "tanglishScriptPenaltyTamil": { task: "tanglish-script-penalty-tamil", scale: 100 },
    }),
};
export default board;
