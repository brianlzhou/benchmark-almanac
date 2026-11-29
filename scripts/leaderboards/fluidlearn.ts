import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "hongbinmiao";
const SLUG = "fluidlearn";

const board: Leaderboard = {
  benchmark: "fluidlearn",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "symbolicBindingString": "Symbolic binding string",
    "symbolicBindingNumber": "Symbolic binding number",
    "feedbackExplorationString": "Feedback exploration string",
    "feedbackExplorationNumber": "Feedback exploration number",
    "symbolicBindingGrid": "Symbolic binding grid",
    "feedbackExplorationGrid": "Feedback exploration grid",
    "contextualAdaptationString": "Contextual adaptation string",
    "contextualAdaptationNumber": "Contextual adaptation number",
    "contextualAdaptationGrid": "Contextual adaptation grid",
    "compositionalInductionString": "Compositional induction string",
    "compositionalInductionNumber": "Compositional induction number",
    "compositionalInductionGrid": "Compositional induction grid",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "symbolicBindingString": { task: "symbolic_binding_string", scale: 1 },
      "symbolicBindingNumber": { task: "symbolic_binding_number", scale: 1 },
      "feedbackExplorationString": { task: "feedback_exploration_string", scale: 1 },
      "feedbackExplorationNumber": { task: "feedback_exploration_number", scale: 1 },
      "symbolicBindingGrid": { task: "symbolic_binding_grid", scale: 1 },
      "feedbackExplorationGrid": { task: "feedback_exploration_grid", scale: 1 },
      "contextualAdaptationString": { task: "contextual_adaptation_string", scale: 1 },
      "contextualAdaptationNumber": { task: "contextual_adaptation_number", scale: 1 },
      "contextualAdaptationGrid": { task: "contextual_adaptation_grid", scale: 1 },
      "compositionalInductionString": { task: "compositional_induction_string", scale: 1 },
      "compositionalInductionNumber": { task: "compositional_induction_number", scale: 1 },
      "compositionalInductionGrid": { task: "compositional_induction_grid", scale: 1 },
    }),
};
export default board;
