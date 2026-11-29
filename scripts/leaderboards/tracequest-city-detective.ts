import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "samvelkoch";
const SLUG = "tracequest-city-detective-towards-agi-attention";

const board: Leaderboard = {
  benchmark: "tracequest-city-detective",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "tracequestCityDetectiveTowardsAgiCompe": "TraceQuest City Detective: Towards AGI Competition version",
    "tracequestMultimodalStartHardStop": "TraceQuest: Multimodal Start / Hard Stop",
    "tracequestMultimodalStartNoHardStop": "TraceQuest: Multimodal Start / No Hard Stop",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "tracequestCityDetectiveTowardsAgiCompe": { task: "TraceQuest City Detective | Towards AGI Competition version", scale: 100 },
      "tracequestMultimodalStartHardStop": { task: "TraceQuest | Multimodal Start / Hard Stop", scale: 100 },
      "tracequestMultimodalStartNoHardStop": { task: "TraceQuest | Multimodal Start / No Hard Stop", scale: 100 },
    }),
};
export default board;
