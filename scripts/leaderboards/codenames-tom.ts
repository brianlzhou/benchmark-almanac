import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "haakakak";
const SLUG = "codenames-tom";

const board: Leaderboard = {
  benchmark: "codenames-tom",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "codenamesTargetSelectionWithProfile": "Codenames Target Selection with profile",
    "codenamesTargetSelectionNoProfile": "Codenames Target Selection no profile",
    "codenamesGuessSelectionWithProfile": "Codenames Guess Selection with profile",
    "codenamesGuessSelectionNoProfile": "Codenames Guess Selection no profile",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "codenamesTargetSelectionWithProfile": { task: "Codenames Target Selection with_profile", scale: 100 },
      "codenamesTargetSelectionNoProfile": { task: "Codenames Target Selection no_profile", scale: 100 },
      "codenamesGuessSelectionWithProfile": { task: "Codenames Guess Selection with_profile", scale: 100 },
      "codenamesGuessSelectionNoProfile": { task: "Codenames Guess Selection no_profile", scale: 100 },
    }),
};
export default board;
