import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "gpreda";
const SLUG = "medqaro-benchmark-for-medical-q-and-a-in-romanian";

const board: Leaderboard = {
  benchmark: "medqaro",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "evaluateMedQaDataset": "Evaluate med qa dataset",
    "evaluateMedQaDatasetBatch02": "Evaluate med qa dataset batch 02",
    "evaluateMedQaDatasetBatch03": "Evaluate med qa dataset batch 03",
    "evaluateMedQaDatasetBatch04": "Evaluate med qa dataset batch 04",
    "evaluateMedQaDatasetBatch05": "Evaluate med qa dataset batch 05",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "evaluateMedQaDataset": { task: "evaluate_med_qa_dataset", scale: 100 },
      "evaluateMedQaDatasetBatch02": { task: "evaluate_med_qa_dataset_batch_02", scale: 100 },
      "evaluateMedQaDatasetBatch03": { task: "evaluate_med_qa_dataset_batch_03", scale: 100 },
      "evaluateMedQaDatasetBatch04": { task: "evaluate_med_qa_dataset_batch_04", scale: 100 },
      "evaluateMedQaDatasetBatch05": { task: "evaluate_med_qa_dataset_batch_05", scale: 100 },
    }),
};
export default board;
