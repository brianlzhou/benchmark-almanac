import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "patrycjawegrzynowicz";
const SLUG = "abc-selective-attention";

const board: Leaderboard = {
  benchmark: "abc-selective-attention",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "selectiveAttentionFeatureSensitiveText": "Selective Attention: Feature-Sensitive Text Counting",
    "selectiveAttentionFeatureSensitiveText2": "Selective Attention: Feature-Sensitive Text Filtering",
    "selectiveAttentionFeatureSensitiveVisu": "Selective Attention: Feature-Sensitive Visual Filtering",
    "selectiveAttentionFeatureSensitiveVisu2": "Selective Attention: Feature-Sensitive Visual Counting",
    "selectiveAttentionStructureSensitiveTe": "Selective Attention: Structure-Sensitive Text Filtering",
    "selectiveAttentionStructureSensitiveTe2": "Selective Attention: Structure-Sensitive Text Counting",
    "selectiveAttentionStructureSensitiveVi": "Selective Attention: Structure-Sensitive Visual Filtering",
    "selectiveAttentionStructureSensitiveVi2": "Selective Attention: Structure-Sensitive Visual Counting",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "selectiveAttentionFeatureSensitiveText": { task: "Selective Attention - Feature-Sensitive Text Counting", scale: 100 },
      "selectiveAttentionFeatureSensitiveText2": { task: "Selective Attention - Feature-Sensitive Text Filtering", scale: 100 },
      "selectiveAttentionFeatureSensitiveVisu": { task: "Selective Attention - Feature-Sensitive Visual Filtering", scale: 100 },
      "selectiveAttentionFeatureSensitiveVisu2": { task: "Selective Attention - Feature-Sensitive Visual Counting", scale: 100 },
      "selectiveAttentionStructureSensitiveTe": { task: "Selective Attention - Structure-Sensitive Text Filtering", scale: 100 },
      "selectiveAttentionStructureSensitiveTe2": { task: "Selective Attention - Structure-Sensitive Text Counting", scale: 100 },
      "selectiveAttentionStructureSensitiveVi": { task: "Selective Attention - Structure-Sensitive Visual Filtering", scale: 100 },
      "selectiveAttentionStructureSensitiveVi2": { task: "Selective Attention - Structure-Sensitive Visual Counting", scale: 100 },
    }),
};
export default board;
