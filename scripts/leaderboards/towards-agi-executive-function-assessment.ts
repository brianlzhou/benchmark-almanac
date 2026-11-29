import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "yossra";
const SLUG = "towards-agi-executive-function-assessment";

const board: Leaderboard = {
  benchmark: "towards-agi-executive-function-assessment",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "nBack": "N back",
    "categorySwitch": "Category switch",
    "ruleShift": "Rule shift",
    "stroop": "Stroop",
    "antisaccade": "Antisaccade",
    "flanker": "Flanker",
    "mixedExecutive": "Mixed executive",
    "dualTaskShift": "Dual task shift",
    "inhibitUpdateShift": "Inhibit update shift",
    "runningMemory": "Running memory",
    "taskSwitching": "Task switching",
    "keepTrack": "Keep track",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "nBack": { task: "n_back", scale: 100 },
      "categorySwitch": { task: "category_switch", scale: 100 },
      "ruleShift": { task: "rule_shift", scale: 100 },
      "stroop": { task: "stroop", scale: 100 },
      "antisaccade": { task: "antisaccade", scale: 100 },
      "flanker": { task: "flanker", scale: 100 },
      "mixedExecutive": { task: "mixed_executive", scale: 100 },
      "dualTaskShift": { task: "dual_task_shift", scale: 100 },
      "inhibitUpdateShift": { task: "inhibit_update_shift", scale: 100 },
      "runningMemory": { task: "running_memory", scale: 100 },
      "taskSwitching": { task: "task_switching", scale: 100 },
      "keepTrack": { task: "keep_track", scale: 100 },
    }),
};
export default board;
