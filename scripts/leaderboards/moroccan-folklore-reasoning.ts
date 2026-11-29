import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "youneseloiarm";
const SLUG = "moroccan-folklore-for-llm-reasoning";

const board: Leaderboard = {
  benchmark: "moroccan-folklore-reasoning",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "moroccanLogicChallengeTask1": "Moroccan Logic Challenge Task 1",
    "moroccanLogicChallengeTask2": "Moroccan Logic Challenge Task 2",
    "moroccanLogicChallengeTask3": "Moroccan Logic Challenge Task 3",
    "moroccanLogicChallengeTask4": "Moroccan Logic Challenge Task 4",
    "moroccanLogicChallengeTask5": "Moroccan Logic Challenge Task 5",
    "moroccanLogicChallengeTask4a": "Moroccan Logic Challenge Task 4a",
    "moroccanLogicChallengeTask4b": "Moroccan Logic Challenge Task 4b",
    "moroccanLogicChallengeTask4c": "Moroccan Logic Challenge Task 4c",
    "moroccanLogicChallengeTask4cD1": "Moroccan Logic Challenge Task 4c-D1",
    "moroccanLogicChallengeTask4cD2": "Moroccan Logic Challenge Task 4c-D2",
    "moroccanLogicChallengeTask6": "Moroccan Logic Challenge Task 6",
    "moroccanLogicChallengeTask6a": "Moroccan Logic Challenge Task 6a",
    "moroccanLogicChallengeTask6Base": "Moroccan Logic Challenge Task 6-base",
    "moroccanLogicChallengeTask7FamilyTreeD": "Moroccan Logic Challenge Task 7: Family Tree (Darija)",
    "moroccanLogicChallengeTask7aFamilyTree": "Moroccan Logic Challenge Task 7a: Family Tree (Darija)",
    "linguisticBaselineTask0": "Linguistic Baseline Task 0",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "moroccanLogicChallengeTask1": { task: "Moroccan Logic Challenge Task 1", scale: 100 },
      "moroccanLogicChallengeTask2": { task: "Moroccan Logic Challenge Task 2", scale: 100 },
      "moroccanLogicChallengeTask3": { task: "Moroccan Logic Challenge Task 3", scale: 100 },
      "moroccanLogicChallengeTask4": { task: "Moroccan Logic Challenge Task 4", scale: 100 },
      "moroccanLogicChallengeTask5": { task: "Moroccan Logic Challenge Task 5", scale: 100 },
      "moroccanLogicChallengeTask4a": { task: "Moroccan Logic Challenge Task 4a", scale: 100 },
      "moroccanLogicChallengeTask4b": { task: "Moroccan Logic Challenge Task 4b", scale: 100 },
      "moroccanLogicChallengeTask4c": { task: "Moroccan Logic Challenge Task 4c", scale: 100 },
      "moroccanLogicChallengeTask4cD1": { task: "Moroccan Logic Challenge Task 4c-D1", scale: 100 },
      "moroccanLogicChallengeTask4cD2": { task: "Moroccan Logic Challenge Task 4c-D2", scale: 100 },
      "moroccanLogicChallengeTask6": { task: "Moroccan Logic Challenge Task 6", scale: 100 },
      "moroccanLogicChallengeTask6a": { task: "Moroccan Logic Challenge Task 6a", scale: 100 },
      "moroccanLogicChallengeTask6Base": { task: "Moroccan Logic Challenge Task 6-base", scale: 100 },
      "moroccanLogicChallengeTask7FamilyTreeD": { task: "Moroccan Logic Challenge Task 7 - Family Tree (Darija)", scale: 100 },
      "moroccanLogicChallengeTask7aFamilyTree": { task: "Moroccan Logic Challenge Task 7a - Family Tree (Darija)", scale: 100 },
      "linguisticBaselineTask0": { task: "Linguistic Baseline Task 0", scale: 100 },
    }),
};
export default board;
