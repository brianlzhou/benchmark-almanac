import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "evanharbaugh";
const SLUG = "agi-attention-benchmark";

const board: Leaderboard = {
  benchmark: "haymaker-cognitive-attention",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "attentionLengthDegradation10k": "Attention length degradation 10k",
    "attentionLengthDegradation50k": "Attention length degradation 50k",
    "attentionLengthDegradation100k": "Attention length degradation 100k",
    "attentionDistractor50k": "Attention distractor 50k",
    "attentionShifting50k": "Attention shifting 50k",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "attentionLengthDegradation10k": { task: "attention_length_degradation_10k", scale: 100 },
      "attentionLengthDegradation50k": { task: "attention_length_degradation_50k", scale: 100 },
      "attentionLengthDegradation100k": { task: "attention_length_degradation_100k", scale: 100 },
      "attentionDistractor50k": { task: "attention_distractor_50k", scale: 100 },
      "attentionShifting50k": { task: "attention_shifting_50k", scale: 100 },
    }),
};
export default board;
