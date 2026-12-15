// MultiHiertt. Tables 4 and 5 and sections 5.2 to 5.4.
// The score is exact match on the MultiHiertt test set. F1 accounts for numerical answers. The systems use task-specific training.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.acl-long.454.pdf';
const digest = '9707a6e02d101a4a4b0cd01c11d2f96ec3a4b97832b711837ff61d97fe2412d5';
const board: Leaderboard = {
  benchmark: 'multihiertt',
  static: 'paper',
  url: 'https://aclanthology.org/2022.acl-long.454/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is exact match on the MultiHiertt test set. F1 accounts for numerical answers. The systems use task-specific training.",
  parts: {
    "exactMatch0": {"name": "Text only", "unit": "%", "better": "higher", "group": "Exact match, evidence"},
    "f10": {"name": "Text only", "unit": "%", "better": "higher", "group": "F1, evidence"},
    "exactMatch1": {"name": "Tables only", "unit": "%", "better": "higher", "group": "Exact match, evidence"},
    "f11": {"name": "Tables only", "unit": "%", "better": "higher", "group": "F1, evidence"},
    "exactMatch2": {"name": "Tables only, 2 or more tables", "unit": "%", "better": "higher", "group": "Exact match, evidence"},
    "f12": {"name": "Tables only, 2 or more tables", "unit": "%", "better": "higher", "group": "F1, evidence"},
    "exactMatch3": {"name": "Text and tables", "unit": "%", "better": "higher", "group": "Exact match, evidence"},
    "f13": {"name": "Text and tables", "unit": "%", "better": "higher", "group": "F1, evidence"},
    "exactMatch4": {"name": "Text and tables, 2 or more tables", "unit": "%", "better": "higher", "group": "Exact match, evidence"},
    "f14": {"name": "Text and tables, 2 or more tables", "unit": "%", "better": "higher", "group": "F1, evidence"},
    "exactMatch5": {"name": "1 step", "unit": "%", "better": "higher", "group": "Exact match, numerical reasoning"},
    "f15": {"name": "1 step", "unit": "%", "better": "higher", "group": "F1, numerical reasoning"},
    "exactMatch6": {"name": "2 steps", "unit": "%", "better": "higher", "group": "Exact match, numerical reasoning"},
    "f16": {"name": "2 steps", "unit": "%", "better": "higher", "group": "F1, numerical reasoning"},
    "exactMatch7": {"name": "3 steps", "unit": "%", "better": "higher", "group": "Exact match, numerical reasoning"},
    "f17": {"name": "3 steps", "unit": "%", "better": "higher", "group": "F1, numerical reasoning"},
    "exactMatch8": {"name": "More than 3 steps", "unit": "%", "better": "higher", "group": "Exact match, numerical reasoning"},
    "f18": {"name": "More than 3 steps", "unit": "%", "better": "higher", "group": "F1, numerical reasoning"},
  },
  stats: {
    "devEm": {"name": "Development exact match", "unit": "%", "better": "higher"},
    "devF1": {"name": "Development F1", "unit": "%", "better": "higher"},
    "f1": {"name": "Test F1", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Longformer-base + Reasoning", "score": 2.86, "setting": "MultiHiertt training", "metrics": {"devEm": 2.71, "devF1": 6.93, "f1": 6.23}},
      {"model": "Facts Retrieving + TAPAS", "score": 7.67, "setting": "MultiHiertt training", "metrics": {"devEm": 8.94, "devF1": 10.7, "f1": 10.04}},
      {"model": "Facts Retrieving + NumNet", "score": 10.77, "setting": "MultiHiertt training", "metrics": {"devEm": 10.32, "devF1": 12.59, "f1": 12.02}},
      {"model": "TAGOP (RoBERTa-large)", "score": 17.81, "setting": "MultiHiertt training", "metrics": {"devEm": 19.16, "devF1": 21.08, "f1": 19.35}},
      {"model": "Facts Retrieving + Seq2Prog", "score": 24.58, "setting": "MultiHiertt training", "metrics": {"devEm": 26.19, "devF1": 28.74, "f1": 26.3}},
      {"model": "FinQANet (RoBERTa-large)", "score": 31.72, "setting": "MultiHiertt training", "metrics": {"devEm": 32.41, "devF1": 35.37, "f1": 33.6}},
      {"model": "MT2Net (BERT-base)", "score": 32.07, "setting": "MultiHiertt training", "metrics": {"devEm": 33.68, "devF1": 35.94, "f1": 33.67}},
      {"model": "MT2Net (BERT-large)", "score": 33.25, "setting": "MultiHiertt training", "metrics": {"devEm": 34.03, "devF1": 36.13, "f1": 34.98}},
      {"model": "MT2Net (RoBERTa-base)", "score": 34.32, "setting": "MultiHiertt training", "metrics": {"devEm": 35.69, "devF1": 37.81, "f1": 36.17}},
      {"model": "MT2Net (RoBERTa-large)", "score": 36.22, "setting": "MultiHiertt training", "metrics": {"devEm": 37.05, "devF1": 39.96, "f1": 38.43, "exactMatch0": 49.26, "f10": 53.29, "exactMatch1": 36.77, "f11": 38.55, "exactMatch2": 24.32, "f12": 24.96, "exactMatch3": 33.04, "f13": 35.15, "exactMatch4": 21.04, "f14": 23.36, "exactMatch5": 43.62, "f15": 47.8, "exactMatch6": 34.67, "f16": 37.91, "exactMatch7": 22.43, "f17": 24.57, "exactMatch8": 15.14, "f18": 17.19}},
    ];
    return checked(rows, 10);
  },
};
export default board;
