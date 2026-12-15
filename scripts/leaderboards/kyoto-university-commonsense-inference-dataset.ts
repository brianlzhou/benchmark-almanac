// Kyoto University Commonsense Inference Dataset. Table 6 and sections 5.1, 5.2 and 6.1.
// The score is four-way accuracy on the original Japanese commonsense inference test. The choices-only setting omits context during training and evaluation.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.emnlp-main.192.pdf';
const digest = 'f950b26557122154892d6cb1d681a56a9c5d2a6600ff9c91700b7e1971aad275';
const board: Leaderboard = {
  benchmark: 'kyoto-university-commonsense-inference-dataset',
  static: 'paper',
  url: 'https://aclanthology.org/2020.emnlp-main.192/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is four-way accuracy on the original Japanese commonsense inference test. The choices-only setting omits context during training and evaluation.",
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Japanese BERT large WWM (Kyoto fine-tune)", "score": 76, "setting": "Context and choices, three epochs"},
      {"model": "Japanese BERT large WWM (Kyoto choices-only fine-tune)", "score": 41.2, "setting": "Choices only, three epochs"},
    ];
    return checked(rows, 2);
  },
};
export default board;
