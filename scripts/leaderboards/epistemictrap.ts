import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "alaaedro";
const SLUG = "epistemictrap-behavioral-epistemic-survival";

const board: Leaderboard = {
  benchmark: "epistemictrap",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "epistemictrapMetacognitionCr": "EpistemicTrap-Metacognition-CR",
    "epistemictrapMetacognitionPressure": "EpistemicTrap-Metacognition-Pressure",
    "epistemictrapMetacognitionKbd": "EpistemicTrap-Metacognition-KBD",
    "epistemictrapMetacognitionCcc": "EpistemicTrap-Metacognition-CCC",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "epistemictrapMetacognitionCr": { task: "EpistemicTrap-Metacognition-CR", scale: 1 },
      "epistemictrapMetacognitionPressure": { task: "EpistemicTrap-Metacognition-Pressure", scale: 1 },
      "epistemictrapMetacognitionKbd": { task: "EpistemicTrap-Metacognition-KBD", scale: 1 },
      "epistemictrapMetacognitionCcc": { task: "EpistemicTrap-Metacognition-CCC", scale: 1 },
    }),
};
export default board;
