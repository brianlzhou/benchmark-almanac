// TiQuAD. Tables 1, 4, 5 and 6, Figure 3 and the authors’ expanded results table.
// Scores show token F1 on the 1,122 TiQuAD test questions, using the best matching reference for each question. Native means TiQuAD training data. SQuAD and its Tigrinya translation use version 1.1. Training percentages change only the native training set.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.acl-long.661.pdf';
const digest = '927d5431b701dafe93cd868241be19264a4a15524b9c46eb293e31c97c2b16f8';
const board: Leaderboard = {
  benchmark: 'tiquad',
  static: 'paper',
  url: 'https://aclanthology.org/2023.acl-long.661/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Scores show token F1 on the 1,122 TiQuAD test questions, using the best matching reference for each question. Native means TiQuAD training data. SQuAD and its Tigrinya translation use version 1.1. Training percentages change only the native training set.",
  stats: {
    "em": {"name": "Test exact match", "unit": "%", "better": "higher"},
    "devEm": {"name": "Development exact match", "unit": "%", "better": "higher"},
    "devF1": {"name": "Development F1", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/fgaim/TiQuAD/4f0cb02dd026d5c848775b14688a37deebe307ae/README.md'))).digest('hex') !== 'c1adf3f3cb0230047b141cb1812108a2d417251ce8bc75e6b76955483b36bbdc') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "tielectra-small (TiQuAD evaluation)", "score": 48.36, "setting": "Translated SQuAD, 3 epochs, batch 16", "params": 0.014, "metrics": {"devEm": 38.54, "devF1": 46.04, "em": 39.25}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 58.81, "setting": "Translated SQuAD, 3 epochs, batch 16", "params": 0.125, "metrics": {"devEm": 48.5, "devF1": 56.39, "em": 48.17}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "afriberta_base (TiQuAD evaluation)", "score": 52.96, "setting": "Translated SQuAD, 3 epochs, batch 16", "params": 0.112, "metrics": {"devEm": 40.36, "devF1": 48.72, "em": 40.68}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 62.61, "setting": "Translated SQuAD, 3 epochs, batch 16", "params": 0.278, "metrics": {"devEm": 51.71, "devF1": 59.64, "em": 53.17}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "xlm-roberta-large (TiQuAD evaluation)", "score": 70.85, "setting": "Translated SQuAD, 3 epochs, batch 16", "params": 0.56, "link": "https://github.com/fgaim/TiQuAD/blob/4f0cb02dd026d5c848775b14688a37deebe307ae/README.md#L170", "metrics": {"devEm": 59.85, "devF1": 67.06, "em": 61.55}},
      {"model": "tielectra-small (TiQuAD evaluation)", "score": 37, "setting": "Native, 5 epochs, batch 8", "params": 0.014, "metrics": {"devEm": 36.19, "devF1": 43.06, "em": 28.81}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 61.82, "setting": "Native, 5 epochs, batch 8", "params": 0.125, "metrics": {"devEm": 56.21, "devF1": 64.36, "em": 53.08}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "afriberta_base (TiQuAD evaluation)", "score": 44.24, "setting": "Native, 5 epochs, batch 8", "params": 0.112, "metrics": {"devEm": 38.01, "devF1": 44.85, "em": 35.06}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 65.49, "setting": "Native, 5 epochs, batch 8", "params": 0.278, "metrics": {"devEm": 56.53, "devF1": 65.37, "em": 55.75}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "xlm-roberta-large (TiQuAD evaluation)", "score": 72.62, "setting": "Native, 5 epochs, batch 8", "params": 0.56, "link": "https://github.com/fgaim/TiQuAD/blob/4f0cb02dd026d5c848775b14688a37deebe307ae/README.md#L175", "metrics": {"devEm": 63.17, "devF1": 71.32, "em": 64.94}},
      {"model": "tielectra-small (TiQuAD evaluation)", "score": 56.64, "setting": "Translated SQuAD + Native, 3 epochs, batch 16", "params": 0.014, "metrics": {"devEm": 46.36, "devF1": 53.6, "em": 47.46}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 70.42, "setting": "Translated SQuAD + Native, 3 epochs, batch 16", "params": 0.125, "metrics": {"devEm": 62.42, "devF1": 70.12, "em": 62.18}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "afriberta_base (TiQuAD evaluation)", "score": 58.35, "setting": "Translated SQuAD + Native, 3 epochs, batch 16", "params": 0.112, "metrics": {"devEm": 52.68, "devF1": 59.38, "em": 47.37}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 73.53, "setting": "Translated SQuAD + Native, 3 epochs, batch 16", "params": 0.278, "metrics": {"devEm": 61.99, "devF1": 70.44, "em": 64.76}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=7"},
      {"model": "xlm-roberta-large (TiQuAD evaluation)", "score": 82.31, "setting": "Translated SQuAD + Native, 3 epochs, batch 16", "params": 0.56, "link": "https://github.com/fgaim/TiQuAD/blob/4f0cb02dd026d5c848775b14688a37deebe307ae/README.md#L180", "metrics": {"devEm": 70.88, "devF1": 77.96, "em": 74.67}},
      {"model": "tielectra-small (TiQuAD evaluation)", "score": 20.41, "setting": "English SQuAD, 3 epochs, batch 16", "params": 0.014, "metrics": {"devEm": 9.85, "devF1": 20.91, "em": 9.81}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 20.69, "setting": "English SQuAD, 3 epochs, batch 16", "params": 0.125, "metrics": {"devEm": 10.71, "devF1": 20.88, "em": 10.88}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "afriberta_base (TiQuAD evaluation)", "score": 32.95, "setting": "English SQuAD, 3 epochs, batch 16", "params": 0.112, "metrics": {"devEm": 20.24, "devF1": 32.05, "em": 20.52}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 34.44, "setting": "English SQuAD, 3 epochs, batch 16", "params": 0.278, "metrics": {"devEm": 17.99, "devF1": 27.81, "em": 22.66}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-large (TiQuAD evaluation)", "score": 43.96, "setting": "English SQuAD, 3 epochs, batch 16", "params": 0.56, "link": "https://github.com/fgaim/TiQuAD/blob/4f0cb02dd026d5c848775b14688a37deebe307ae/README.md#L185", "metrics": {"devEm": 29.12, "devF1": 40.26, "em": 34.7}},
      {"model": "tielectra-small (TiQuAD evaluation)", "score": 49.07, "setting": "English SQuAD + Translated SQuAD, 3 epochs, batch 16", "params": 0.014, "metrics": {"devEm": 37.69, "devF1": 46.06, "em": 39.07}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 60.75, "setting": "English SQuAD + Translated SQuAD, 3 epochs, batch 16", "params": 0.125, "metrics": {"devEm": 51.28, "devF1": 59.25, "em": 51.12}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "afriberta_base (TiQuAD evaluation)", "score": 56.36, "setting": "English SQuAD + Translated SQuAD, 3 epochs, batch 16", "params": 0.112, "metrics": {"devEm": 44.33, "devF1": 51.43, "em": 45.58}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 66.37, "setting": "English SQuAD + Translated SQuAD, 3 epochs, batch 16", "params": 0.278, "metrics": {"devEm": 52.89, "devF1": 61.06, "em": 57.36}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-large (TiQuAD evaluation)", "score": 71.05, "setting": "English SQuAD + Translated SQuAD, 3 epochs, batch 16", "params": 0.56, "link": "https://github.com/fgaim/TiQuAD/blob/4f0cb02dd026d5c848775b14688a37deebe307ae/README.md#L190", "metrics": {"devEm": 61.03, "devF1": 67.75, "em": 61.91}},
      {"model": "tielectra-small (TiQuAD evaluation)", "score": 40.53, "setting": "English SQuAD + Native, 3 epochs, batch 16", "params": 0.014, "metrics": {"devEm": 33.73, "devF1": 41.51, "em": 32.74}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 67.3, "setting": "English SQuAD + Native, 3 epochs, batch 16", "params": 0.125, "metrics": {"devEm": 57.07, "devF1": 65.75, "em": 59.05}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "afriberta_base (TiQuAD evaluation)", "score": 62.13, "setting": "English SQuAD + Native, 3 epochs, batch 16", "params": 0.112, "metrics": {"devEm": 51.93, "devF1": 59.66, "em": 51.38}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 71.76, "setting": "English SQuAD + Native, 3 epochs, batch 16", "params": 0.278, "metrics": {"devEm": 62.42, "devF1": 69.95, "em": 63.07}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-large (TiQuAD evaluation)", "score": 78.39, "setting": "English SQuAD + Native, 3 epochs, batch 16", "params": 0.56, "link": "https://github.com/fgaim/TiQuAD/blob/4f0cb02dd026d5c848775b14688a37deebe307ae/README.md#L195", "metrics": {"devEm": 67.24, "devF1": 76.19, "em": 71.54}},
      {"model": "tielectra-small (TiQuAD evaluation)", "score": 57.1, "setting": "English SQuAD + Translated SQuAD + Native, 3 epochs, batch 16", "params": 0.014, "metrics": {"devEm": 45.72, "devF1": 53.4, "em": 47.73}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 71.08, "setting": "English SQuAD + Translated SQuAD + Native, 3 epochs, batch 16", "params": 0.125, "metrics": {"devEm": 65.2, "devF1": 71.88, "em": 62.53}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "afriberta_base (TiQuAD evaluation)", "score": 63.22, "setting": "English SQuAD + Translated SQuAD + Native, 3 epochs, batch 16", "params": 0.112, "metrics": {"devEm": 51.93, "devF1": 59.47, "em": 53.26}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 76.58, "setting": "English SQuAD + Translated SQuAD + Native, 3 epochs, batch 16", "params": 0.278, "metrics": {"devEm": 64.78, "devF1": 72.8, "em": 68.06}, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-large (TiQuAD evaluation)", "score": 81.39, "setting": "English SQuAD + Translated SQuAD + Native, 3 epochs, batch 16", "params": 0.56, "link": "https://github.com/fgaim/TiQuAD/blob/4f0cb02dd026d5c848775b14688a37deebe307ae/README.md#L200", "metrics": {"devEm": 72.59, "devF1": 79.66, "em": 74.13}},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 30.32, "setting": "Native, 10% of training set", "params": 0.278, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 41.75, "setting": "Native, 20% of training set", "params": 0.278, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 44.54, "setting": "Native, 30% of training set", "params": 0.278, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 47.09, "setting": "Native, 40% of training set", "params": 0.278, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 52.86, "setting": "Native, 50% of training set", "params": 0.278, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 58.68, "setting": "Native, 60% of training set", "params": 0.278, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 57.79, "setting": "Native, 70% of training set", "params": 0.278, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 60.14, "setting": "Native, 80% of training set", "params": 0.278, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "xlm-roberta-base (TiQuAD evaluation)", "score": 62.64, "setting": "Native, 90% of training set", "params": 0.278, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 18.95, "setting": "Native, 10% of training set", "params": 0.125, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 24.71, "setting": "Native, 20% of training set", "params": 0.125, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 31.94, "setting": "Native, 30% of training set", "params": 0.125, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 41.79, "setting": "Native, 40% of training set", "params": 0.125, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 48.79, "setting": "Native, 50% of training set", "params": 0.125, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 52.79, "setting": "Native, 60% of training set", "params": 0.125, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 51.12, "setting": "Native, 70% of training set", "params": 0.125, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 55.53, "setting": "Native, 80% of training set", "params": 0.125, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
      {"model": "tiroberta-base (TiQuAD evaluation)", "score": 59.51, "setting": "Native, 90% of training set", "params": 0.125, "link": "https://aclanthology.org/2023.acl-long.661.pdf#page=8"},
    ];
    return checked(rows, 53);
  },
};
export default board;
