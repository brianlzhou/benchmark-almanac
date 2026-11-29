import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "brucec";
const SLUG = "ephlang-bench";

const board: Leaderboard = {
  benchmark: "ephlang-bench",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "ephlangBenchmarkEasy": "EphLang Benchmark Easy",
    "ephlangBenchmarkMedium": "EphLang Benchmark Medium",
    "ephlangBenchmarkHard": "EphLang Benchmark Hard",
    "ephlangBenchmarkBaseline": "EphLang Benchmark Baseline",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "ephlangBenchmarkEasy": { task: "EphLang Benchmark Easy", scale: 100 },
      "ephlangBenchmarkMedium": { task: "EphLang Benchmark Medium", scale: 100 },
      "ephlangBenchmarkHard": { task: "EphLang Benchmark Hard", scale: 100 },
      "ephlangBenchmarkBaseline": { task: "EphLang Benchmark Baseline", scale: 100 },
    }),
};
export default board;
