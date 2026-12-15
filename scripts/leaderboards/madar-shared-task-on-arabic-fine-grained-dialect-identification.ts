// MADAR Shared Task on Arabic Fine-Grained Dialect Identification. Tables 7 to 9 and bibliography.
// The score is official macro F1 on the 26-way MADAR travel-domain test, covering 25 city dialects and Modern Standard Arabic.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/W19-4622.pdf';
const digest = '2f0a277d7ff1169b7a89094890de99052afb51435de4019635c9b9bdab31112d';
const board: Leaderboard = {
  benchmark: 'madar-shared-task-on-arabic-fine-grained-dialect-identification',
  static: 'paper',
  url: 'https://aclanthology.org/W19-4622/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is official macro F1 on the 26-way MADAR travel-domain test, covering 25 city dialects and Modern Standard Arabic.",
  stats: {
    "p": {"name": "Precision", "unit": "%", "better": "higher"},
    "r": {"name": "Recall", "unit": "%", "better": "higher"},
    "city": {"name": "City accuracy", "unit": "%", "better": "higher"},
    "country": {"name": "Country accuracy", "unit": "%", "better": "higher"},
    "region": {"name": "Region accuracy", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "SMarT Classifier", "score": 67.31, "submitter": "SMarT", "metrics": {"p": 67.73, "r": 67.33, "city": 67.33, "country": 75.69, "region": 85.13}},
      {"model": "MICHAEL", "score": 52.96, "submitter": "MICHAEL", "metrics": {"p": 53.38, "r": 53.25, "city": 53.25, "country": 62.29, "region": 73.9}},
      {"model": "Character 5-gram LM", "score": 64.74, "metrics": {"p": 65.01, "r": 64.75, "city": 64.75, "country": 73.65, "region": 83.4}},
    ];
    return checked(rows, 3);
  },
};
export default board;
