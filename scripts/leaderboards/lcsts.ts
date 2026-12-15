// LCSTS. Table 2 and section 4.
// The score is ROUGE-1 on the rated LCSTS test subset. All four runs use beam size 10.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/D15-1229.pdf';
const digest = '5315c487091554a059992a65277397365684f47c3575d4b70d1956aa2febab1b';
const board: Leaderboard = {
  benchmark: 'lcsts',
  static: 'paper',
  url: 'https://aclanthology.org/D15-1229/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is ROUGE-1 on the rated LCSTS test subset. All four runs use beam size 10.",
  stats: {
    "rouge2": {"name": "ROUGE-2", "unit": "score", "better": "higher"},
    "rougeL": {"name": "ROUGE-L", "unit": "score", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "RNN", "score": 0.043, "setting": "Word input, beam size 10", "metrics": {"rouge2": 0.025, "rougeL": 0.043}},
      {"model": "RNN", "score": 0.061, "setting": "Character input, beam size 10", "metrics": {"rouge2": 0.028, "rougeL": 0.057}},
      {"model": "RNN + Context", "score": 0.087, "setting": "Word input, beam size 10", "metrics": {"rouge2": 0.054, "rougeL": 0.085}},
      {"model": "RNN + Context", "score": 0.108, "setting": "Character input, beam size 10", "metrics": {"rouge2": 0.073, "rougeL": 0.107}},
    ];
    return checked(rows, 4);
  },
};
export default board;
