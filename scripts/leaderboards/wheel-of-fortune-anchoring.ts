import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "anur7ag";
const SLUG = "wheel-of-fortune";

const board: Leaderboard = {
  benchmark: "wheel-of-fortune-anchoring",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "wofBaselineAccuracy": "Wof-baseline-accuracy",
    "wofAnchorThinking": "Wof-anchor-thinking",
    "wofAnchorRandom": "Wof-anchor-random",
    "wofAnchorTicketId": "Wof-anchor-ticket-id",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "wof-classic-anchor", 100, {
      "wofBaselineAccuracy": { task: "wof-baseline-accuracy", scale: 100 },
      "wofAnchorThinking": { task: "wof-anchor-thinking", scale: 100 },
      "wofAnchorRandom": { task: "wof-anchor-random", scale: 100 },
      "wofAnchorTicketId": { task: "wof-anchor-ticket-id", scale: 100 },
    }),
};
export default board;
