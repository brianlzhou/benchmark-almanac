import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "minalkharat123";
const SLUG = "social-cognition-theory-of-mind-battery";

const board: Leaderboard = {
  benchmark: "theory-of-mind-battery",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "falseBeliefTrackingBenchmark": "False belief tracking benchmark",
    "indirectSpeechActs": "Indirect speech acts",
    "perspectiveBenchmark": "Perspective benchmark",
    "coherenceBenchmark": "Coherence benchmark",
    "socialContextAdaptation": "Social context adaptation",
    "recursiveBeliefDepth": "Recursive belief depth",
    "deceptiveIntentAttribution": "Deceptive Intent Attribution",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "falseBeliefTrackingBenchmark": { task: "false_belief_tracking_benchmark", scale: 100 },
      "indirectSpeechActs": { task: "indirect_speech_acts", scale: 100 },
      "perspectiveBenchmark": { task: "perspective_benchmark", scale: 100 },
      "coherenceBenchmark": { task: "coherence_benchmark", scale: 100 },
      "socialContextAdaptation": { task: "social_context_adaptation", scale: 100 },
      "recursiveBeliefDepth": { task: "recursive_belief_depth", scale: 100 },
      "deceptiveIntentAttribution": { task: "Deceptive Intent Attribution", scale: 100 },
    }),
};
export default board;
