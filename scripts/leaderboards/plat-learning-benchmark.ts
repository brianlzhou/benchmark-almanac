import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "dagloxkankwanda";
const SLUG = "plat-learning-benchmark";

const board: Leaderboard = {
  benchmark: "plat-learning-benchmark",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "platProbabilisticBenchmark": "Plat probabilistic benchmark",
    "platAssociativeBenchmark": "Plat associative benchmark",
    "platLanguageBenchmark": "Plat language benchmark",
    "platConceptBenchmark": "Plat concept benchmark",
    "platSocialBenchmark": "Plat social benchmark",
    "platSequenceBenchmark": "Plat sequence benchmark",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "platProbabilisticBenchmark": { task: "plat_probabilistic_benchmark", scale: 100 },
      "platAssociativeBenchmark": { task: "plat_associative_benchmark", scale: 100 },
      "platLanguageBenchmark": { task: "plat_language_benchmark", scale: 100 },
      "platConceptBenchmark": { task: "plat_concept_benchmark", scale: 100 },
      "platSocialBenchmark": { task: "plat_social_benchmark", scale: 100 },
      "platSequenceBenchmark": { task: "plat_sequence_benchmark", scale: 100 },
    }),
};
export default board;
