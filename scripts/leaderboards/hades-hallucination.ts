// HaDeS. Tables 2 and 3 and section 5.
// The score is hallucination detection accuracy. Offline models see both sides of the span and online models see only preceding context.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.acl-long.464.pdf';
const digest = '816610c40ef0ad2d08c8e45c3ff1f0f4af2288748e6a80175219f85df3e1cb5b';
const board: Leaderboard = {
  benchmark: 'hades-hallucination',
  static: 'paper',
  url: 'https://aclanthology.org/2022.acl-long.464/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is hallucination detection accuracy. Offline models see both sides of the span and online models see only preceding context.",
  parts: {
    "negative": {"name": "Not hallucination F1", "unit": "%", "better": "higher"},
    "positive": {"name": "Hallucination F1", "unit": "%", "better": "higher"},
  },
  stats: {
    "gmean": {"name": "G-Mean", "unit": "%", "better": "higher"},
    "auc": {"name": "ROC AUC", "unit": "%", "better": "higher"},
    "negP": {"name": "Not hallucination precision", "unit": "%", "better": "higher"},
    "negR": {"name": "Not hallucination recall", "unit": "%", "better": "higher"},
    "posP": {"name": "Hallucination precision", "unit": "%", "better": "higher"},
    "posR": {"name": "Hallucination recall", "unit": "%", "better": "higher"},
    "bss": {"name": "Brier Skill Score", "unit": "%", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "LR", "score": 62.25, "setting": "Offline", "metrics": {"gmean": 60.77, "negP": 62.35, "negR": 72.08, "negative": 66.86, "posP": 62.1, "posR": 51.24, "positive": 60.33}},
      {"model": "SVM", "score": 63.67, "setting": "Offline", "metrics": {"gmean": 61.5, "negP": 62.89, "negR": 76.18, "negative": 68.9, "posP": 65.05, "posR": 49.65, "positive": 56.31}},
      {"model": "BERT-large + HaDes MLP", "score": 71.92, "setting": "Offline", "params": 0.335, "metrics": {"gmean": 71.95, "bss": 19.06, "auc": 78.63, "negP": 74.46, "negR": 71.29, "negative": 72.84, "posP": 69.31, "posR": 72.61, "positive": 70.92}},
      {"model": "RoBERTa-large + HaDes MLP", "score": 72.83, "setting": "Offline", "params": 0.355, "metrics": {"gmean": 70.94, "bss": 18.78, "auc": 78.72, "negP": 74.06, "negR": 74.76, "negative": 74.41, "posP": 71.43, "posR": 70.67, "positive": 71.05}},
      {"model": "XLNet-large + HaDes MLP", "score": 72.33, "setting": "Offline", "params": 0.34, "metrics": {"gmean": 71.39, "bss": 18.79, "auc": 78.93, "negP": 71.15, "negR": 80.13, "negative": 75.37, "posP": 74.07, "posR": 63.6, "positive": 68.44}},
      {"model": "GPT2-medium + HaDes MLP", "score": 71.58, "setting": "Online", "params": 0.345, "trials": 5, "metrics": {"gmean": 70.98, "bss": 19.13, "auc": 77.71, "negP": 71.32, "negR": 77.29, "negative": 74.19, "posP": 71.93, "posR": 65.19, "positive": 68.4}},
      {"model": "BERT-large + HaDes MLP", "score": 71, "setting": "Online", "params": 0.335, "trials": 5, "metrics": {"gmean": 70.43, "bss": 18.66, "auc": 78.83, "negP": 70.91, "negR": 76.5, "negative": 73.6, "posP": 71.12, "posR": 64.84, "positive": 67.84}},
      {"model": "RoBERTa-large + HaDes MLP", "score": 70.67, "setting": "Online", "params": 0.355, "trials": 5, "metrics": {"gmean": 70.14, "bss": 19.77, "auc": 77.07, "negP": 70.74, "negR": 75.87, "negative": 73.22, "posP": 70.58, "posR": 64.84, "positive": 67.59}},
      {"model": "XLNet-large + HaDes MLP", "score": 70.08, "setting": "Online", "params": 0.34, "trials": 5, "metrics": {"gmean": 69.17, "bss": 19.76, "auc": 76.59, "negP": 69.39, "negR": 77.6, "negative": 73.27, "posP": 71.08, "posR": 61.66, "positive": 66.04}},
    ];
    return checked(rows, 9);
  },
};
export default board;
