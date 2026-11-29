import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "alaaedro";
const SLUG = "evidence-bounded-metacognition";

const board: Leaderboard = {
  benchmark: "evidence-bounded-metacognition",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "evidenceBoundedMetacognitionPweu": "Evidence-Bounded-Metacognition-PWEU",
    "evidenceBoundedMetacognitionEba": "Evidence-Bounded-Metacognition-EBA",
    "evidenceBoundedMetacognitionCsa": "Evidence-Bounded-Metacognition-CSA",
    "evidenceBoundedMetacognitionEta": "Evidence-Bounded-Metacognition-ETA",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "evidenceBoundedMetacognitionPweu": { task: "Evidence-Bounded-Metacognition-PWEU", scale: 1 },
      "evidenceBoundedMetacognitionEba": { task: "Evidence-Bounded-Metacognition-EBA", scale: 1 },
      "evidenceBoundedMetacognitionCsa": { task: "Evidence-Bounded-Metacognition-CSA", scale: 1 },
      "evidenceBoundedMetacognitionEta": { task: "Evidence-Bounded-Metacognition-ETA", scale: 1 },
    }),
};
export default board;
