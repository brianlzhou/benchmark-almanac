import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "raphab";
const SLUG = "grammargym";

const board: Leaderboard = {
  benchmark: "grammargym",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "aglRegexInferenceWithPassiveLearningOr": "AGL: Regex inference with passive learning: Ordered samples, invalids mixed in",
    "aglGenerationFromPassiveLearningOrdere": "AGL: Generation from passive learning: Ordered samples, invalids mixed in",
    "aglBaselineNoTrainingData": "AGL: Baseline: no training data",
    "aglPassiveLearningOrderedSamplesOnlyVa": "AGL: Passive learning: Ordered samples, only valids",
    "aglPassiveLearningOrderedSamplesInvali": "AGL: Passive learning: Ordered samples, invalids mixed in",
    "aglPassiveLearningUnorderedSamplesInva": "AGL: Passive learning: Unordered samples, invalids mixed in",
    "aglFakeHistoryAllCorrectOrderedSamples": "AGL: Fake history all correct: Ordered samples, invalids mixed in",
    "aglFakeHistoryAllIncorrectOrderedSampl": "AGL: Fake history all incorrect: Ordered samples, invalids mixed in",
    "aglActiveLearningOneShotOrderedSamples": "AGL: Active learning one shot: Ordered samples, invalids mixed in",
    "aglActiveLearningOneShotWithReasoningF": "AGL: Active learning one shot with reasoning for oracle: Ordered samples, invalids mixed in",
    "emergentCreoleCoordination": "Emergent Creole Coordination",
    "aglRegexInferenceWithPassiveLearningAn": "AGL: Regex inference with passive learning and reasoning: Ordered samples, invalids mixed in",
    "aglGenerationFromPassiveLearningWithDi": "AGL: Generation from passive learning with diversity: Ordered samples, invalids mixed in",
    "emergentCreoleCoordinationNvaQOVsAOQNV": "Emergent Creole Coordination: NVA Q O vs A O Q N V , alternating turns , more rounds , exploration incitation",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "aglRegexInferenceWithPassiveLearningOr": { task: "AGL: Regex inference with passive learning - Ordered samples, invalids mixed in", scale: 100 },
      "aglGenerationFromPassiveLearningOrdere": { task: "AGL: Generation from passive learning - Ordered samples, invalids mixed in", scale: 100 },
      "aglBaselineNoTrainingData": { task: "AGL: Baseline - no training data", scale: 100 },
      "aglPassiveLearningOrderedSamplesOnlyVa": { task: "AGL: Passive learning - Ordered samples, only valids", scale: 100 },
      "aglPassiveLearningOrderedSamplesInvali": { task: "AGL: Passive learning - Ordered samples, invalids mixed in", scale: 100 },
      "aglPassiveLearningUnorderedSamplesInva": { task: "AGL: Passive learning - Unordered samples, invalids mixed in", scale: 100 },
      "aglFakeHistoryAllCorrectOrderedSamples": { task: "AGL: Fake history all correct - Ordered samples, invalids mixed in", scale: 100 },
      "aglFakeHistoryAllIncorrectOrderedSampl": { task: "AGL: Fake history all incorrect - Ordered samples, invalids mixed in", scale: 100 },
      "aglActiveLearningOneShotOrderedSamples": { task: "AGL: Active learning one shot - Ordered samples, invalids mixed in", scale: 100 },
      "aglActiveLearningOneShotWithReasoningF": { task: "AGL: Active learning one shot with reasoning for oracle - Ordered samples, invalids mixed in", scale: 100 },
      "emergentCreoleCoordination": { task: "Emergent Creole Coordination", scale: 100 },
      "aglRegexInferenceWithPassiveLearningAn": { task: "AGL: Regex inference with passive learning and reasoning - Ordered samples, invalids mixed in", scale: 100 },
      "aglGenerationFromPassiveLearningWithDi": { task: "AGL: Generation from passive learning  with diversity - Ordered samples, invalids mixed in", scale: 100 },
      "emergentCreoleCoordinationNvaQOVsAOQNV": { task: "Emergent Creole Coordination: NVA Q O vs A O Q N V ; alternating turns ; more rounds ; exploration incitation", scale: 100 },
    }),
};
export default board;
