import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "pawanmali";
const SLUG = "aria";

const board: Leaderboard = {
  benchmark: "aria-adaptive-rule-induction",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "ariaSetShifting": "ARIA: Set-Shifting",
    "ariaSampleEfficiency": "ARIA: Sample Efficiency",
    "ariaMetaLearning": "ARIA: Meta-Learning",
    "ariaInterferenceResistance": "ARIA: Interference Resistance",
    "ariaCrossDomainTransfer": "ARIA: Cross-Domain Transfer",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "ARIA: Complexity Scaling", 1, {
      "ariaSetShifting": { task: "ARIA: Set-Shifting", scale: 1 },
      "ariaSampleEfficiency": { task: "ARIA: Sample Efficiency", scale: 1 },
      "ariaMetaLearning": { task: "ARIA: Meta-Learning", scale: 1 },
      "ariaInterferenceResistance": { task: "ARIA: Interference Resistance", scale: 1 },
      "ariaCrossDomainTransfer": { task: "ARIA: Cross-Domain Transfer", scale: 1 },
    }),
};
export default board;
