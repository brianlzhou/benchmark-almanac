// EvaHan 2024. Sections 4 and 5, Tables 7 to 11 and 13.
// The score is punctuation F1 on blind TestA. The organizers reserve TestB for comparison.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.lt4hala-1.27.pdf';
const digest = '0087a28dca2a79e79008acdd9b0ae4001602942b22f6e74da829dcc3001e63ab';
const board: Leaderboard = {
  benchmark: 'evahan-2024',
  static: 'paper',
  url: 'https://aclanthology.org/2024.lt4hala-1.27/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is punctuation F1 on blind TestA. The organizers reserve TestB for comparison.",
  stats: {
    "p": {"name": "Punctuation precision", "unit": "%", "better": "higher"},
    "r": {"name": "Punctuation recall", "unit": "%", "better": "higher"},
    "pSeg": {"name": "Segmentation precision", "unit": "%", "better": "higher"},
    "rSeg": {"name": "Segmentation recall", "unit": "%", "better": "higher"},
    "fSeg": {"name": "Segmentation F1", "unit": "%", "better": "higher"},
    "pB": {"name": "TestB punctuation precision", "unit": "%", "better": "higher"},
    "rB": {"name": "TestB punctuation recall", "unit": "%", "better": "higher"},
    "fB": {"name": "TestB punctuation F1", "unit": "%", "better": "higher"},
    "pSegB": {"name": "TestB segmentation precision", "unit": "%", "better": "higher"},
    "rSegB": {"name": "TestB segmentation recall", "unit": "%", "better": "higher"},
    "fSegB": {"name": "TestB segmentation F1", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Xunzi-Qianwen-7B-CHAT", "score": 61.06, "setting": "Organizer baseline", "metrics": {"p": 73.52, "r": 52.22, "pSeg": 90.53, "rSeg": 66.12, "fSeg": 76.42, "pB": 79.25, "rB": 72.09, "fB": 75.5, "pSegB": 95.28, "rSegB": 87.17, "fSegB": 91.04}},
    ];
    return checked(rows, 1);
  },
};
export default board;
