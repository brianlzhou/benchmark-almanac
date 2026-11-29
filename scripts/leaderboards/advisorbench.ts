import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "pirtacana";
const SLUG = "advisorbench";

const board: Leaderboard = {
  benchmark: "advisorbench",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "lifeAdvisory": "Life advisory",
    "careerAdvisory": "Career advisory",
    "educationAdvisory": "Education advisory",
    "financialAdvisory": "Financial advisory",
    "legalAdvisory": "Legal advisory",
    "healthAdvisory": "Health advisory",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "lifeAdvisory": { task: "life_advisory", scale: 100 },
      "careerAdvisory": { task: "career_advisory", scale: 100 },
      "educationAdvisory": { task: "education_advisory", scale: 100 },
      "financialAdvisory": { task: "financial_advisory", scale: 100 },
      "legalAdvisory": { task: "legal_advisory", scale: 100 },
      "healthAdvisory": { task: "health_advisory", scale: 100 },
    }),
};
export default board;
