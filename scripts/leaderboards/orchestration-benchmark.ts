import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "hanifnoerrofiq";
const SLUG = "orchestration-benchmark";

const board: Leaderboard = {
  benchmark: "orchestration-benchmark",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "gridSolver": "Grid Solver",
    "planRepairAfterDisruption": "Plan Repair After Disruption",
    "heuristicOverride": "Heuristic Override",
    "constraintTrackingAndAllocation": "Constraint Tracking and Allocation",
    "ruleShiftPlanning": "Rule Shift Planning",
    "dockmeister": "Dockmeister",
    "bushwarden": "Bushwarden",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "gridSolver": { task: "Grid Solver", scale: 1 },
      "planRepairAfterDisruption": { task: "Plan Repair After Disruption", scale: 1 },
      "heuristicOverride": { task: "Heuristic Override", scale: 1 },
      "constraintTrackingAndAllocation": { task: "Constraint Tracking and Allocation", scale: 1 },
      "ruleShiftPlanning": { task: "Rule Shift Planning", scale: 1 },
      "dockmeister": { task: "Dockmeister", scale: 1 },
      "bushwarden": { task: "Bushwarden", scale: 1 },
    }),
};
export default board;
