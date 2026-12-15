// CoQCat. Section 4.2.1 and the ALIA-40b-instruct-2601 Catalan table.
// The score is CoQCat test F1 as a percentage. ALIA uses zero-shot prompting in the LM Evaluation Harness after instruction tuning that includes CoQCat training examples.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://huggingface.co/BSC-LT/ALIA-40b-instruct-2601/raw/fa2aa4004f542b0d85f5181b48084d3faa46797d/README.md';
const digest = '45fafc0b12a0e6f2c656e0800f0afd61904d517824b1db2839588c64179e1778';
const board: Leaderboard = {
  benchmark: 'coqcat',
  static: 'paper',
  url: 'https://huggingface.co/BSC-LT/ALIA-40b-instruct-2601/blob/fa2aa4004f542b0d85f5181b48084d3faa46797d/README.md',
  feed,
  terms: "The authors publish this results table on huggingface.co. See the linked source for attribution and terms.",
  headline: "The score is CoQCat test F1 as a percentage. ALIA uses zero-shot prompting in the LM Evaluation Harness after instruction tuning that includes CoQCat training examples.",
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "ALIA-40b-instruct-2601", "score": 60, "setting": "Zero-shot, LM Evaluation Harness", "link": "https://huggingface.co/BSC-LT/ALIA-40b-instruct-2601/blob/fa2aa4004f542b0d85f5181b48084d3faa46797d/README.md#L692"},
    ];
    return checked(rows, 1);
  },
};
export default board;
