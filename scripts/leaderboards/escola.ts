// EsCoLA. Tables 3 and 4.
// The score is acceptability accuracy on the full OutDomain test split after training and validation on InDomain.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.lrec-main.554.pdf';
const digest = 'a86a673d66478313120d439538c44f217ea8069a5d510f5bdd8f3a59314f4cb0';
const board: Leaderboard = {
  benchmark: 'escola',
  static: 'paper',
  url: 'https://aclanthology.org/2024.lrec-main.554/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is acceptability accuracy on the full OutDomain test split after training and validation on InDomain.",
  stats: {
    "mcc": {"name": "Matthews correlation", "unit": "score", "better": "higher"},
    "splitMcc": {"name": "Half-split Matthews correlation", "unit": "score", "better": "higher"},
    "inMcc": {"name": "InDomain five-fold Matthews correlation", "unit": "score", "better": "higher"},
    "splitAcc": {"name": "Half-split accuracy", "unit": "%", "better": "higher"},
    "inAcc": {"name": "InDomain five-fold accuracy", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "IXABERTesv2 (EsCoLA fine-tune)", "score": 80, "setting": "InDomain training and validation, five epochs", "metrics": {"mcc": 0.5, "splitMcc": 0.03, "splitAcc": 68, "inMcc": 0.29, "inAcc": 73}},
      {"model": "RoBERTa-large-bne (EsCoLA fine-tune)", "score": 80, "setting": "InDomain training and validation, five epochs", "metrics": {"mcc": 0.51, "splitMcc": 0.59, "splitAcc": 84, "inMcc": 0.45, "inAcc": 77}},
      {"model": "XLM-RoBERTa-large (EsCoLA fine-tune)", "score": 81, "setting": "InDomain training and validation, five epochs", "metrics": {"mcc": 0.52, "splitMcc": 0.2, "splitAcc": 69, "inMcc": 0.33, "inAcc": 74}},
      {"model": "mDeBERTa-v3 (EsCoLA fine-tune)", "score": 85, "setting": "InDomain training and validation, five epochs", "metrics": {"mcc": 0.63, "splitMcc": 0.68, "splitAcc": 87, "inMcc": 0.52, "inAcc": 80}},
    ];
    return checked(rows, 4);
  },
};
export default board;
