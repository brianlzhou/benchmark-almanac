import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "arshchawla";
const SLUG = "zelusbench";

const board: Leaderboard = {
  benchmark: "zelusbench",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "zelusbenchShiftingLowPart": "Zelusbench shifting low",
    "zelusbenchShiftingMedium": "Zelusbench shifting medium",
    "zelusbenchShiftingHighPart": "Zelusbench shifting high",
    "zelusbenchSustainedShort": "Zelusbench sustained short",
    "zelusbenchSustainedMedium": "Zelusbench sustained medium",
    "zelusbenchSustainedLong": "Zelusbench sustained long",
    "zelusbenchSelectiveLowPart": "Zelusbench selective low",
    "zelusbenchSelectiveMedium": "Zelusbench selective medium",
    "zelusbenchSelectiveHighPart": "Zelusbench selective high",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "zelusbenchShiftingLowPart": { task: "zelusbench_shifting_low", scale: 100 },
      "zelusbenchShiftingMedium": { task: "zelusbench_shifting_medium", scale: 100 },
      "zelusbenchShiftingHighPart": { task: "zelusbench_shifting_high", scale: 100 },
      "zelusbenchSustainedShort": { task: "zelusbench_sustained_short", scale: 100 },
      "zelusbenchSustainedMedium": { task: "zelusbench_sustained_medium", scale: 100 },
      "zelusbenchSustainedLong": { task: "zelusbench_sustained_long", scale: 100 },
      "zelusbenchSelectiveLowPart": { task: "zelusbench_selective_low", scale: 100 },
      "zelusbenchSelectiveMedium": { task: "zelusbench_selective_medium", scale: 100 },
      "zelusbenchSelectiveHighPart": { task: "zelusbench_selective_high", scale: 100 },
    }),
};
export default board;
