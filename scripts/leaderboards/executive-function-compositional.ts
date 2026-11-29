import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "savahaselk";
const SLUG = "executive-function-compositional";

const board: Leaderboard = {
  benchmark: "executive-function-compositional",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "executiveFunctionCompositionalFGX": "Executive Function Compositional f(g(X))",
    "executiveFunctionCompositionalFX": "Executive Function Compositional f(x)",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "executiveFunctionCompositionalFGX": { task: "Executive Function Compositional f(g(X))", scale: 100 },
      "executiveFunctionCompositionalFX": { task: "Executive Function Compositional f(x)", scale: 100 },
    }),
};
export default board;
