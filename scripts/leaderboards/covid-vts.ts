// COVID-VTS. Tables 5, 7 and 8.
// The score is classification accuracy on the COVID-VTS test split.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.eacl-main.14.pdf';
const digest = '13f8f00192db7607ca40ed389accd3b1d721f1b908880ed9d3a096343bc7a530';
const board: Leaderboard = {
  benchmark: 'covid-vts',
  static: 'paper',
  url: 'https://aclanthology.org/2023.eacl-main.14/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is classification accuracy on the COVID-VTS test split.",
  stats: {
    "f1": {"name": "F1", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "CLIP4Clip", "score": 57.3, "setting": "Full model", "metrics": {"f1": 55.8}},
      {"model": "CLIP2Video", "score": 59.4, "setting": "Full model", "metrics": {"f1": 56.8}},
      {"model": "VideoClip", "score": 50.4, "setting": "Full model", "metrics": {"f1": 49.5}},
      {"model": "McCrae", "score": 62.7, "setting": "Full model", "metrics": {"f1": 62.3}},
      {"model": "MTS", "score": 56.3, "setting": "Full model", "metrics": {"f1": 55.4}},
      {"model": "MMT", "score": 61.2, "setting": "Full model", "metrics": {"f1": 60.6}},
      {"model": "TwtrDetective", "score": 68.1, "setting": "Full model", "metrics": {"f1": 67.9}},
      {"model": "TwtrDetective", "score": 64.4, "setting": "Without Event Alert Module", "metrics": {"f1": 64.5}},
      {"model": "TwtrDetective", "score": 66.3, "setting": "Without PCA", "metrics": {"f1": 65.9}},
      {"model": "TwtrDetective", "score": 66.6, "setting": "Without claim and video pair", "metrics": {"f1": 66.3}},
      {"model": "TwtrDetective", "score": 67.2, "setting": "Without claim and speech pair", "metrics": {"f1": 67}},
      {"model": "TwtrDetective", "score": 67.5, "setting": "Without speech and video pair", "metrics": {"f1": 67.2}},
    ];
    return checked(rows, 12);
  },
};
export default board;
