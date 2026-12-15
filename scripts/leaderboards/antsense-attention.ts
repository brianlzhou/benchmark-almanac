import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "yangjunlin123456";
const SLUG = "antsense-attention-benchmark";

const board: Leaderboard = {
  benchmark: "antsense-attention",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "antsenseAttentionCrossmodalProbe": "Antsense attention crossmodal probe",
    "antsenseAttentionShiftProbe": "Antsense attention shift probe",
    "antsenseAttentionFilterProbe": "Antsense attention filter probe",
    "antsenseAttentionAlertProbe": "Antsense attention alert probe",
    "antsenseAttentionMulticalcProbe": "Antsense attention multicalc probe",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "antsenseAttentionCrossmodalProbe": { task: "antsense_attention_crossmodal_probe", scale: 100 },
      "antsenseAttentionShiftProbe": { task: "antsense_attention_shift_probe", scale: 100 },
      "antsenseAttentionFilterProbe": { task: "antsense_attention_filter_probe", scale: 100 },
      "antsenseAttentionAlertProbe": { task: "antsense_attention_alert_probe", scale: 100 },
      "antsenseAttentionMulticalcProbe": { task: "antsense_attention_multicalc_probe", scale: 100 },
    }),
};
export default board;
