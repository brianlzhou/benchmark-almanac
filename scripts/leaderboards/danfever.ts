// DanFEVER. Tables 6 and 7.
// The score is weighted test F1 for three-way claim verification using ten-fold cross-validation.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2021.nodalida-main.47.pdf';
const digest = '6305e4c8daa3f041341bf96d649cdd2227684b9a5e927cf7169b9e7321183d88';
const board: Leaderboard = {
  benchmark: 'danfever',
  static: 'paper',
  url: 'https://aclanthology.org/2021.nodalida-main.47/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is weighted test F1 for three-way claim verification using ten-fold cross-validation.",
  stats: {
    "train": {"name": "Training F1", "unit": "%", "better": "higher"},
    "duration": {"name": "Training and evaluation time", "unit": "minutes", "better": "lower"},
    "bs": {"name": "Batch size", "unit": "count"},
    "epochs": {"name": "Epochs", "unit": "count"},
    "lr": {"name": "Peak learning rate", "unit": "score"},
    "wd": {"name": "Weight decay", "unit": "score"},
    "dr": {"name": "Dropout", "unit": "score"},
    "cm00": {"name": "Not enough information, predicted not enough information", "unit": "count"},
    "cm01": {"name": "Not enough information, predicted refuted", "unit": "count"},
    "cm02": {"name": "Not enough information, predicted supported", "unit": "count"},
    "cm10": {"name": "Refuted, predicted not enough information", "unit": "count"},
    "cm11": {"name": "Refuted, predicted refuted", "unit": "count"},
    "cm12": {"name": "Refuted, predicted supported", "unit": "count"},
    "cm20": {"name": "Supported, predicted not enough information", "unit": "count"},
    "cm21": {"name": "Supported, predicted refuted", "unit": "count"},
    "cm22": {"name": "Supported, predicted supported", "unit": "count"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "mBERT (DanFEVER fine-tune)", "score": 85, "setting": "10-fold cross-validation, RMSProp", "params": 0.11, "metrics": {"train": 94.5, "duration": 850, "bs": 32, "epochs": 40, "lr": 1e-05, "wd": 1e-06, "dr": 0.3}},
      {"model": "XLM-RoBERTa Small (DanFEVER fine-tune)", "score": 78.5, "setting": "10-fold cross-validation, RMSProp", "params": 0.27, "metrics": {"train": 78.8, "duration": 700, "bs": 32, "epochs": 40, "lr": 1e-05, "wd": 0, "dr": 0}},
      {"model": "XLM-RoBERTa Large (DanFEVER fine-tune)", "score": 90.2, "setting": "10-fold cross-validation, RMSProp", "params": 0.55, "metrics": {"train": 98.5, "duration": 1100, "bs": 8, "epochs": 20, "lr": 5e-06, "wd": 0, "dr": 0, "cm00": 1118, "cm01": 7, "cm02": 2, "cm10": 6, "cm11": 1643, "cm12": 507, "cm20": 4, "cm21": 441, "cm22": 2679}},
      {"model": "NordicBERT (DanFEVER fine-tune)", "score": 65.5, "setting": "10-fold cross-validation, RMSProp", "params": 0.11, "metrics": {"train": 65.5, "duration": 400, "bs": 32, "epochs": 20, "lr": 0.001, "wd": 0, "dr": 0.1}},
    ];
    return checked(rows, 4);
  },
};
export default board;
