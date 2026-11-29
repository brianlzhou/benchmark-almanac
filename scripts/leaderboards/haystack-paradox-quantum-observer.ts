import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "wolframbopp";
const SLUG = "measuring-progress-toward-agi";

const board: Leaderboard = {
  benchmark: "haystack-paradox-quantum-observer",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "quantumObserverEasy3Steps": "Quantum Observer: Easy (3 Steps)",
    "quantumObserverHard10StepsAliasing": "Quantum Observer: Hard (10 Steps + Aliasing)",
    "quantumObserverMedium6Steps": "Quantum Observer: Medium (6 Steps)",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "quantumObserverEasy3Steps": { task: "Quantum Observer - Easy (3 Steps)", scale: 1 },
      "quantumObserverHard10StepsAliasing": { task: "Quantum Observer - Hard (10 Steps + Aliasing)", scale: 1 },
      "quantumObserverMedium6Steps": { task: "Quantum Observer - Medium (6 Steps)", scale: 1 },
    }),
};
export default board;
