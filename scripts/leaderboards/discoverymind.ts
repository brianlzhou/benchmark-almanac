import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "wklyb1";
const SLUG = "discoverymind";

const board: Leaderboard = {
  benchmark: "discoverymind",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "discoveryMindNonShift": "Discovery mind non shift",
    "discoveryMindInhibition": "Discovery mind inhibition",
    "discoveryMindShift": "Discovery mind shift",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "discoveryMindNonShift": { task: "discovery_mind_non_shift", scale: 1 },
      "discoveryMindInhibition": { task: "discovery_mind_inhibition", scale: 1 },
      "discoveryMindShift": { task: "discovery_mind_shift", scale: 1 },
    }),
};
export default board;
