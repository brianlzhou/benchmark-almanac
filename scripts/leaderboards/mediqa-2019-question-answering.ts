// MEDIQA 2019 Question Answering. Tables 2 and 5 and sections 4 and 5.3.
// The score is relevant answer classification accuracy on MEDIQA-QA as a fraction. MRR and Spearman correlation measure ranking on the same test.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/W19-5039.pdf';
const digest = 'bba4c4823fbf480319b109c653ea76f09fabb99c2304cfb12a8af3a382568945';
const board: Leaderboard = {
  benchmark: 'mediqa-2019-question-answering',
  static: 'paper',
  url: 'https://aclanthology.org/W19-5039/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is relevant answer classification accuracy on MEDIQA-QA as a fraction. MRR and Spearman correlation measure ranking on the same test.",
  stats: {
    "p": {"name": "Precision", "unit": "score", "better": "higher"},
    "mrr": {"name": "Mean reciprocal rank", "unit": "score", "better": "higher"},
    "rho": {"name": "Spearman correlation", "unit": "score", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "MT-DNN", "score": 0.78, "setting": "Multi-Source, MT-DNN and SciBERT majority vote", "submitter": "DoubleTransfer", "models": ["MT-DNN", "SciBERT", "Multi-Source"], "metrics": {"p": 0.8191, "mrr": 0.9367, "rho": 0.238}},
      {"model": "Pentagon joint answer classifiers", "score": 0.765, "setting": "Filtering and pairwise ranking with NLI and RQE embeddings", "submitter": "Pentagon", "metrics": {"p": 0.7766, "mrr": 0.9622, "rho": 0.338}},
      {"model": "DUT-NLP adversarial multi-task network", "score": 0.745, "setting": "Joint RQE and QA", "submitter": "DUT-NLP", "metrics": {"p": 0.7466, "mrr": 0.9061, "rho": 0.106}},
      {"model": "CHiQA", "score": 0.517, "setting": "Provided answers", "metrics": {"p": 0.5167, "mrr": 0.895, "rho": 0.315}},
    ];
    return checked(rows, 4);
  },
};
export default board;
