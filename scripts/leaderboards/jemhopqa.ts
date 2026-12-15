// JEMHopQA. Tables 6 to 9 and sections 6.1 to 6.3.
// The score is answer exact match on the original 120-question JEMHopQA test. The authors average three runs at temperature 1.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.lrec-main.831.pdf';
const digest = '8d967093c7ce20afbc29e7dce8c038113b1bf90a3983c3c2cddef74e2249213e';
const board: Leaderboard = {
  benchmark: 'jemhopqa',
  static: 'paper',
  url: 'https://aclanthology.org/2024.lrec-main.831/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is answer exact match on the original 120-question JEMHopQA test. The authors average three runs at temperature 1.",
  parts: {
    "compem": {"name": "Composition", "unit": "%", "better": "higher", "group": "Answer exact match"},
    "compsimilar": {"name": "Composition", "unit": "%", "better": "higher", "group": "Answer similarity match"},
    "compent": {"name": "Composition", "unit": "%", "better": "higher", "group": "Entity F1"},
    "comprel": {"name": "Composition", "unit": "%", "better": "higher", "group": "Relation F1"},
    "compfull": {"name": "Composition", "unit": "%", "better": "higher", "group": "Full derivation F1"},
    "compareem": {"name": "Comparison", "unit": "%", "better": "higher", "group": "Answer exact match"},
    "comparesimilar": {"name": "Comparison", "unit": "%", "better": "higher", "group": "Answer similarity match"},
    "compareent": {"name": "Comparison", "unit": "%", "better": "higher", "group": "Entity F1"},
    "comparerel": {"name": "Comparison", "unit": "%", "better": "higher", "group": "Relation F1"},
    "comparefull": {"name": "Comparison", "unit": "%", "better": "higher", "group": "Full derivation F1"},
  },
  stats: {
    "sm": {"name": "Answer similarity match", "unit": "%", "better": "higher"},
    "limit": {"name": "Output token limit", "unit": "tokens"},
    "ent": {"name": "Entity F1", "unit": "%", "better": "higher"},
    "rel": {"name": "Relation F1", "unit": "%", "better": "higher"},
    "full": {"name": "Full derivation F1", "unit": "%", "better": "higher"},
    "coverageFull": {"name": "Full derivation coverage", "unit": "%", "better": "higher"},
    "coveragePartial": {"name": "Partial derivation coverage", "unit": "%"},
    "coverageNo": {"name": "No derivation coverage", "unit": "%", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "gpt-4-0613", "score": 48.9, "setting": "Zero-shot", "trials": 3, "metrics": {"sm": 50.7, "limit": 32}},
      {"model": "gpt-4-0613", "score": 55.6, "setting": "5-shot", "trials": 3, "metrics": {"sm": 57.1, "limit": 32}},
      {"model": "gpt-4-0613", "score": 59.7, "setting": "5-shot with chain of thought", "trials": 3, "metrics": {"sm": 62.9, "limit": 256, "compem": 30.5, "compsimilar": 38.5, "compent": 55.2, "comprel": 72, "compfull": 60.6, "compareem": 78.5, "comparesimilar": 78.5, "compareent": 72.4, "comparerel": 70.7, "comparefull": 71.8, "ent": 65.6, "rel": 71.2, "full": 67.4, "coverageFull": 40, "coveragePartial": 23.3, "coverageNo": 36.6}},
    ];
    return checked(rows, 3);
  },
};
export default board;
