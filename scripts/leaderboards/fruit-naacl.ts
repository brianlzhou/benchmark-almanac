// FRUIT. Tables 4 to 7 and Appendix Tables A1 and A2.
// The score is UpdateROUGE-1 on the gold evaluation set, on the paper’s 0 to 100 scale.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.naacl-main.269.pdf';
const digest = '4d040ac2a38c2540ac4a4e49bd19ff6c62fd3662b1655cd27beaae43b8152032';
const board: Leaderboard = {
  benchmark: 'fruit-naacl',
  static: 'paper',
  url: 'https://aclanthology.org/2022.naacl-main.269/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is UpdateROUGE-1 on the gold evaluation set, on the paper’s 0 to 100 scale.",
  stats: {
    "r2": {"name": "UpdateROUGE-2", "unit": "score", "better": "higher"},
    "rl": {"name": "UpdateROUGE-L", "unit": "score", "better": "higher"},
    "ep": {"name": "Entity precision", "unit": "score", "better": "higher"},
    "er": {"name": "Entity recall", "unit": "score", "better": "higher"},
    "silver1": {"name": "Silver UpdateROUGE-1", "unit": "score", "better": "higher"},
    "silver2": {"name": "Silver UpdateROUGE-2", "unit": "score", "better": "higher"},
    "silverL": {"name": "Silver UpdateROUGE-L", "unit": "score", "better": "higher"},
    "silverP": {"name": "Silver entity precision", "unit": "score", "better": "higher"},
    "silverR": {"name": "Silver entity recall", "unit": "score", "better": "higher"},
    "rouge1": {"name": "Standard ROUGE-1", "unit": "score", "better": "higher"},
    "rouge2": {"name": "Standard ROUGE-2", "unit": "score", "better": "higher"},
    "rougeL": {"name": "Standard ROUGE-L", "unit": "score", "better": "higher"},
    "unsupported": {"name": "Unsupported entity tokens", "unit": "count", "better": "lower"},
    "silverLast": {"name": "Silver evidence measure", "unit": "score"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "T5-Large (FRUIT fine-tune)", "score": 31.1, "setting": "Source only", "metrics": {"r2": 18.4, "rl": 24.4, "ep": 52.7, "er": 44.9, "unsupported": 2.67, "silver1": 26.8, "silver2": 15.9, "silverL": 22.3, "silverP": 56.3, "silverR": 29.8, "silverLast": 2.33}},
      {"model": "T5-Large (FRUIT fine-tune)", "score": 44.3, "setting": "Evidence input", "metrics": {"r2": 29.4, "rl": 36.8, "ep": 62.2, "er": 50.7, "unsupported": 2.34, "silver1": 39.2, "silver2": 27.3, "silverL": 34.2, "silverP": 66.9, "silverR": 42.4, "silverLast": 1.63}},
      {"model": "EdiT5-Small", "score": 41.2, "setting": "Standard", "metrics": {"r2": 27.3, "rl": 35.3, "ep": 62.4, "er": 44.9, "unsupported": 1.71, "silver1": 37.8, "silver2": 24.9, "silverL": 32.6, "silverP": 61.4, "silverR": 41.2, "silverLast": 1.53}},
      {"model": "EdiT5-Base", "score": 47, "setting": "Standard", "metrics": {"r2": 32.1, "rl": 39.7, "ep": 62.2, "er": 54.9, "unsupported": 2.28, "silver1": 42.8, "silver2": 28.7, "silverL": 36.4, "silverP": 60.5, "silverR": 49.2, "silverLast": 2.32}},
      {"model": "EdiT5-Large", "score": 46.3, "setting": "Standard", "metrics": {"r2": 32.4, "rl": 39.6, "ep": 67.2, "er": 53.1, "unsupported": 1.54, "silver1": 42.7, "silver2": 29.9, "silverL": 37.2, "silverP": 66.1, "silverR": 47.5, "silverLast": 1.47, "rouge1": 78.6, "rouge2": 69.1, "rougeL": 72.7}},
      {"model": "EdiT5-3B", "score": 47.4, "setting": "Standard", "metrics": {"r2": 34, "rl": 41.1, "ep": 69.9, "er": 52.5, "unsupported": 1.58, "silver1": 43.8, "silver2": 31.5, "silverL": 38.6, "silverP": 68.4, "silverR": 48.6, "silverLast": 1.53}},
      {"model": "EdiT5-Large", "score": 45.5, "setting": "Without diff", "metrics": {"r2": 31.7, "rl": 39.1, "ep": 66.8, "er": 50.8, "unsupported": 1.66}},
      {"model": "EdiT5-Large", "score": 45.1, "setting": "Without reference tokens", "metrics": {"r2": 31.6, "rl": 38.8, "ep": 66.3, "er": 50.7, "unsupported": 1.89}},
    ];
    return checked(rows, 8);
  },
};
export default board;
