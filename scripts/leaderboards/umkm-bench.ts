import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "rizkynandapraditia";
const SLUG = "umkm-bench";

const board: Leaderboard = {
  benchmark: "umkm-bench",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "umkmBenchFormal": "Umkm-bench-formal",
    "umkmBenchNoisy": "Umkm-bench-noisy",
    "umkmBenchSlang": "Umkm-bench-slang",
    "umkmBenchNoguard": "Umkm-bench-noguard",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "umkmBenchFormal": { task: "umkm-bench-formal", scale: 100 },
      "umkmBenchNoisy": { task: "umkm-bench-noisy", scale: 100 },
      "umkmBenchSlang": { task: "umkm-bench-slang", scale: 100 },
      "umkmBenchNoguard": { task: "umkm-bench-noguard", scale: 100 },
    }),
};
export default board;
