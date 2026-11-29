import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "jonpaulcacioli";
const SLUG = "classical-minds-modern-machines";

const board: Leaderboard = {
  benchmark: "classical-minds-modern-machines",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "magnitudeExecutiveFunctionsV6": "Magnitude executive functions v6",
    "attentionalSelectionRivalryV6": "Attentional selection rivalry v6",
    "overhypothesisInductionV6": "Overhypothesis induction v6",
    "metacognitiveCalibrationV7": "Metacognitive calibration v7",
    "mutualExclusivityPragmaticsV8": "Mutual exclusivity pragmatics v8",
    "prospectiveRegulationV1": "Prospective regulation v1",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "magnitudeExecutiveFunctionsV6": { task: "magnitude_executive_functions_v6", scale: 100 },
      "attentionalSelectionRivalryV6": { task: "attentional_selection_rivalry_v6", scale: 100 },
      "overhypothesisInductionV6": { task: "overhypothesis_induction_v6", scale: 100 },
      "metacognitiveCalibrationV7": { task: "metacognitive_calibration_v7", scale: 100 },
      "mutualExclusivityPragmaticsV8": { task: "mutual_exclusivity_pragmatics_v8", scale: 100 },
      "prospectiveRegulationV1": { task: "prospective_regulation_v1", scale: 100 },
    }),
};
export default board;
