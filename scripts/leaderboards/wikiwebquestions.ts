// WikiWebQuestions. Tables 1 and 2, Section 6 and training resources.
// Exact answer match on the 1,431-question WikiWebQuestions test set. The authors execute the predicted SPARQL and compare the returned answers with the gold answers. Macro F1 averages answer F1 over questions.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.emnlp-main.353.pdf';
const digest = '7e566d4a44757f3cec24c0202b91ceb5d747e1445322107b3816b98497d65e5e';
const board: Leaderboard = {
  benchmark: 'wikiwebquestions',
  static: 'paper',
  url: 'https://aclanthology.org/2023.emnlp-main.353/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Exact answer match on the 1,431-question WikiWebQuestions test set. The authors execute the predicted SPARQL and compare the returned answers with the gold answers. Macro F1 averages answer F1 over questions.",
  stats: {
    "f1": {"name": "Macro F1", "unit": "%", "better": "higher"},
    "devEm": {"name": "Development exact match", "unit": "%", "better": "higher"},
    "devF1": {"name": "Development macro F1", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "WikiSP", "score": 65.5, "setting": "LLaMA-7B fine-tuned on Alpaca and WikiWebQuestions, 5× WikiWebQuestions sampling, 3 epochs, fine-tuned ReFinED", "params": 7, "metrics": {"f1": 71.9, "devEm": 75.6, "devF1": 76.9}},
    ];
    return checked(rows, 1);
  },
};
export default board;
