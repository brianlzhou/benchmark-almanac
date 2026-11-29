import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "ngarai";
const SLUG = "stratagem-theory-of-mindgame";

const board: Leaderboard = {
  benchmark: "stratagem-theory-of-mindgame",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "mindgamesSocialCognition": "Mindgames social cognition",
    "mindgamesSocialCognitionHard": "Mindgames social cognition hard",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "mindgamesSocialCognition": { task: "mindgames_social_cognition", scale: 100 },
      "mindgamesSocialCognitionHard": { task: "mindgames_social_cognition_hard", scale: 100 },
    }),
};
export default board;
