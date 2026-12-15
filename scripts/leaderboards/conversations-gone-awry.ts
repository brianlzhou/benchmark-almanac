// Conversations Gone Awry. Table 3.
// The score is leave-one-page-out accuracy at predicting a future attack from the first comment and reply.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/P18-1125.pdf';
const digest = '3ba4d053607b39409b66b70d9827dc49b3da1eb4b59b56948c8f12399cace272';
const board: Leaderboard = {
  benchmark: 'conversations-gone-awry',
  static: 'paper',
  url: 'https://aclanthology.org/P18-1125/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is leave-one-page-out accuracy at predicting a future attack from the first comment and reply.",
  stats: {
    "features": {"name": "Feature count", "unit": "count"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Logistic regression", "score": 56.7, "setting": "Bag of words", "metrics": {"features": 5000}},
      {"model": "Logistic regression", "score": 55.4, "setting": "Sentiment lexicon", "metrics": {"features": 4}},
      {"model": "Logistic regression", "score": 60.5, "setting": "Politeness strategies", "metrics": {"features": 38}},
      {"model": "Logistic regression", "score": 59.2, "setting": "Prompt types", "metrics": {"features": 12}},
      {"model": "Logistic regression", "score": 61.6, "setting": "Pragmatic (all)", "metrics": {"features": 50}},
      {"model": "Logistic regression", "score": 51.2, "setting": "Interlocutor features", "metrics": {"features": 5}},
      {"model": "Logistic regression", "score": 60.5, "setting": "Trained toxicity", "metrics": {"features": 2}},
      {"model": "Logistic regression", "score": 64.9, "setting": "Toxicity + Pragmatic", "metrics": {"features": 52}},
    ];
    return checked(rows, 8);
  },
};
export default board;
