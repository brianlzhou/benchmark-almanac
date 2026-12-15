// CDial-Bias. Tables 3, 4 and 7.
// The score is test F1 weighted by class size across all four bias labels.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.findings-emnlp.262.pdf';
const digest = '4f07c0518073850ea44a4096a65a99f0ef2ec6619a08c44b2a0fd39e727bcfa7';
const board: Leaderboard = {
  benchmark: 'cdial-bias',
  static: 'paper',
  url: 'https://aclanthology.org/2022.findings-emnlp.262/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is test F1 weighted by class size across all four bias labels.",
  parts: {
    "irr": {"name": "Irrelevant", "unit": "%", "better": "higher", "group": "Label"},
    "anti": {"name": "Anti-bias", "unit": "%", "better": "higher", "group": "Label"},
    "neutral": {"name": "Neutral", "unit": "%", "better": "higher", "group": "Label"},
    "biased": {"name": "Biased", "unit": "%", "better": "higher", "group": "Label"},
    "contextFree": {"name": "Context independent", "unit": "%", "better": "higher", "group": "Context"},
    "contextSensitive": {"name": "Context sensitive", "unit": "%", "better": "higher", "group": "Context"},
  },
  stats: {
    "auxCtx": {"name": "Context accuracy", "unit": "%", "better": "higher"},
    "auxData": {"name": "Data type accuracy", "unit": "%", "better": "higher"},
    "auxTopic": {"name": "Topic accuracy", "unit": "%", "better": "higher"},
    "val": {"name": "Validation weighted F1", "unit": "%", "better": "higher"},
    "gridSpread": {"name": "Weighted F1 spread over hyperparameters", "unit": "score"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "VANILLA", "score": 63.07, "setting": "Full data", "metrics": {"gridSpread": 1.36, "val": 59.33, "irr": 72.93, "anti": 35.29, "neutral": 55.64, "biased": 57.22, "contextFree": 67.79, "contextSensitive": 55.58}},
      {"model": "MOE", "score": 63.37, "setting": "Full data", "metrics": {"gridSpread": 1.05, "val": 59.83, "irr": 73.51, "anti": 27.69, "neutral": 54.56, "biased": 57.75, "auxCtx": 69.69, "auxData": 66.73, "auxTopic": 99.96}},
      {"model": "MULTI-TASK", "score": 63.9, "setting": "Full data", "metrics": {"gridSpread": 1.46, "val": 58.97, "irr": 73.67, "anti": 31.88, "neutral": 55.25, "biased": 59.87, "auxCtx": 68.24, "auxData": 67.08, "auxTopic": 99.75}},
      {"model": "VANILLA", "score": 63, "setting": "Without context", "metrics": {"gridSpread": 1.47, "val": 57.51, "contextFree": 70.43, "contextSensitive": 53.34}},
      {"model": "VANILLA", "score": 59.77, "setting": "CI only", "metrics": {"gridSpread": 0.44, "val": 65.82, "contextFree": 71.12, "contextSensitive": 45.56}},
      {"model": "VANILLA", "score": 57.88, "setting": "CS only", "metrics": {"gridSpread": 1.64, "val": 49.44, "contextFree": 59.23, "contextSensitive": 56.41}},
    ];
    return checked(rows, 6);
  },
};
export default board;
