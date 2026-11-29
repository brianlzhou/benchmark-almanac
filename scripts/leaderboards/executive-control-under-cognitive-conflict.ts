import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "anvithpothula";
const SLUG = "executive-control-under-cognitive-conflict-ecuc";

const board: Leaderboard = {
  benchmark: "executive-control-under-cognitive-conflict",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "task2LetterCounting": "TASK2 letter counting",
    "task3ConditionalRules": "TASK3 conditional rules",
    "allTasksCombinedExecutiveControlBenchm": "ALL TASKS COMBINED executive control benchmark",
    "task1PerspectiveShift": "TASK1 perspective shift",
    "task4HabitualOverride": "TASK4 habitual override",
    "task5StateTracking": "TASK5 state tracking",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "task2LetterCounting": { task: "TASK2_letter_counting", scale: 100 },
      "task3ConditionalRules": { task: "TASK3_conditional_rules", scale: 100 },
      "allTasksCombinedExecutiveControlBenchm": { task: "ALL_TASKS_COMBINED_executive_control_benchmark", scale: 100 },
      "task1PerspectiveShift": { task: "TASK1_perspective_shift", scale: 100 },
      "task4HabitualOverride": { task: "TASK4_habitual_override", scale: 100 },
      "task5StateTracking": { task: "TASK5_state_tracking", scale: 100 },
    }),
};
export default board;
