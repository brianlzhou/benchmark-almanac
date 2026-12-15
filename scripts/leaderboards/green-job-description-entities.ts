// Green Job Description Entity Recognition. ESCOXLM-R Table 2, GREEN row.
// The score is entity span F1 on the GREEN job description test set. The ESCOXLM-R paper compares four systems across all five labels.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.acl-long.662.pdf';
const digest = 'd60f0790d1fbafa0a5560bf59aff015511682dc1abbd5144d950e7943bb6d6da';
const board: Leaderboard = {
  benchmark: 'green-job-description-entities',
  static: 'paper',
  url: 'https://aclanthology.org/2023.acl-long.662/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is entity span F1 on the GREEN job description test set. The ESCOXLM-R paper compares four systems across all five labels.",
  host: "ESCOXLM-R",
  stats: {
    "sd": {"name": "Standard deviation", "unit": "%"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "CRF", "score": 31.8},
      {"model": "XLM-R large (GREEN fine-tune)", "score": 49, "metrics": {"sd": 2.4}},
      {"model": "XLM-R large + DAPT (GREEN fine-tune)", "score": 47.5, "metrics": {"sd": 0.7}},
      {"model": "ESCOXLM-R (GREEN fine-tune)", "score": 51.2, "metrics": {"sd": 2.1}},
    ];
    return checked(rows, 4);
  },
};
export default board;
