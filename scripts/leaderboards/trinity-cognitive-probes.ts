import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "playra";
const SLUG = "trinity-cognitive-probes";

const board: Leaderboard = {
  benchmark: "trinity-cognitive-probes",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "trinityMetacognitionProbe": "Trinity Metacognition Probe",
    "thlpMcBenchmark": "Thlp mc benchmark",
    "tagpMcBenchmark": "Tagp mc benchmark",
    "tscpMcBenchmark": "Tscp mc benchmark",
    "tefbMcBenchmark": "Tefb mc benchmark",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "trinityMetacognitionProbe": { task: "Trinity Metacognition Probe", scale: 100 },
      "thlpMcBenchmark": { task: "thlp_mc_benchmark", scale: 100 },
      "tagpMcBenchmark": { task: "tagp_mc_benchmark", scale: 100 },
      "tscpMcBenchmark": { task: "tscp_mc_benchmark", scale: 100 },
      "tefbMcBenchmark": { task: "tefb_mc_benchmark", scale: 100 },
    }),
};
export default board;
