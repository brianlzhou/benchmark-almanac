// DialFact. Tables 6 to 8, 10 to 12 and section 5.3.2.
// The score is three-way claim verification accuracy on the full test set, including non-verifiable claims in the NEI category.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.acl-long.263.pdf';
const digest = 'a9f3228b9baf1d10b3c688ad38d30f13924753f819a9f32ae5f9682ddb123304';
const board: Leaderboard = {
  benchmark: 'dialfact',
  static: 'paper',
  url: 'https://aclanthology.org/2022.acl-long.263/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is three-way claim verification accuracy on the full test set, including non-verifiable claims in the NEI category.",
  parts: {
    "generated": {"name": "Generated claims", "unit": "%", "better": "higher"},
    "written": {"name": "Written claims", "unit": "%", "better": "higher"},
    "restricted": {"name": "Only verifiable NEI claims", "unit": "%", "better": "higher"},
  },
  stats: {
    "macro": {"name": "Macro F1", "unit": "%", "better": "higher"},
    "generatedF1": {"name": "Generated macro F1", "unit": "%", "better": "higher"},
    "writtenF1": {"name": "Written macro F1", "unit": "%", "better": "higher"},
    "val": {"name": "Validation accuracy", "unit": "%", "better": "higher"},
    "valF1": {"name": "Validation macro F1", "unit": "%", "better": "higher"},
    "restrictedF1": {"name": "Restricted macro F1", "unit": "%", "better": "higher"},
    "binary": {"name": "Binary accuracy", "unit": "%", "better": "higher"},
    "binaryF1": {"name": "Binary macro F1", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "DNLI", "score": 43.3, "setting": "Oracle evidence", "metrics": {"macro": 35.4, "val": 42, "valF1": 34.9, "restricted": 43.8, "restrictedF1": 33.7, "binary": 48.1, "binaryF1": 46.5, "generated": 50.9, "generatedF1": 38.4, "written": 34.8, "writtenF1": 31}},
      {"model": "DNLI", "score": 39.1, "setting": "Wiki evidence", "metrics": {"macro": 31.5, "val": 39, "valF1": 31.1, "restricted": 41.3, "restrictedF1": 32.2, "binary": 47.2, "binaryF1": 46.3}},
      {"model": "DNLI", "score": 38.4, "setting": "DPR evidence", "metrics": {"macro": 29.5, "val": 38.2, "valF1": 30.1, "restricted": 41.3, "restrictedF1": 30.4, "binary": 43.9, "binaryF1": 42}},
      {"model": "DECODE", "score": 37.8, "setting": "Oracle evidence", "metrics": {"macro": 30.3, "val": 31.6, "valF1": 29.2, "restricted": 41.8, "restrictedF1": 31.7, "binary": 65.4, "binaryF1": 62.5, "generated": 36.5, "generatedF1": 30.4, "written": 39.3, "writtenF1": 30.1}},
      {"model": "DECODE", "score": 35.3, "setting": "Wiki evidence", "metrics": {"macro": 25.3, "val": 33.5, "valF1": 25.7, "restricted": 39, "restrictedF1": 26.7, "binary": 63.2, "binaryF1": 52.2}},
      {"model": "DECODE", "score": 34.5, "setting": "DPR evidence", "metrics": {"macro": 22.5, "val": 31.1, "valF1": 21.2, "restricted": 38.1, "restrictedF1": 23.8, "binary": 62.3, "binaryF1": 47.1}},
      {"model": "VitaminC", "score": 57.6, "setting": "Oracle evidence", "metrics": {"macro": 56.1, "val": 60.5, "valF1": 58.4, "restricted": 52.7, "restrictedF1": 52.9, "binary": 76.2, "binaryF1": 67.7, "generated": 48.9, "generatedF1": 42.1, "written": 60.8, "writtenF1": 60.3}},
      {"model": "VitaminC", "score": 46.2, "setting": "Wiki evidence", "metrics": {"macro": 44.7, "val": 45.2, "valF1": 43.8, "restricted": 41.3, "restrictedF1": 40.8, "binary": 70.6, "binaryF1": 60.8}},
      {"model": "VitaminC", "score": 45.9, "setting": "DPR evidence", "metrics": {"macro": 44.2, "val": 46.1, "valF1": 44.2, "restricted": 41.1, "restrictedF1": 40.9, "binary": 69.8, "binaryF1": 61.6}},
      {"model": "CorefBert-Colloquial", "score": 61.4, "setting": "Oracle evidence", "metrics": {"macro": 60, "val": 64.5, "valF1": 63, "restricted": 64.1, "restrictedF1": 61.9, "binary": 72.3, "binaryF1": 71.8, "generated": 56.9, "generatedF1": 51.6, "written": 66.4, "writtenF1": 65.5}},
      {"model": "CorefBert-Colloquial", "score": 47.6, "setting": "Wiki evidence", "metrics": {"macro": 45.2, "val": 46.8, "valF1": 44.4, "restricted": 50.1, "restrictedF1": 46.5, "binary": 63.3, "binaryF1": 62.9}},
      {"model": "CorefBert-Colloquial", "score": 46.4, "setting": "DPR evidence", "metrics": {"macro": 41.1, "val": 46.2, "valF1": 42.4, "restricted": 50, "restrictedF1": 43, "binary": 57.7, "binaryF1": 57.7}},
      {"model": "Colloquial", "score": 63.5, "setting": "Oracle evidence", "metrics": {"macro": 62.8, "val": 65, "valF1": 63.1, "restricted": 63.4, "restrictedF1": 62.3, "binary": 76.8, "binaryF1": 75.2, "generated": 61.3, "generatedF1": 56.9, "written": 64.7, "writtenF1": 64.6}},
      {"model": "Colloquial", "score": 48.1, "setting": "Wiki evidence", "metrics": {"macro": 46.3, "val": 48.6, "valF1": 46.5, "restricted": 48.1, "restrictedF1": 45.9, "binary": 66.4, "binaryF1": 65.1}},
      {"model": "Colloquial", "score": 48.7, "setting": "DPR evidence", "metrics": {"macro": 46.4, "val": 51.3, "valF1": 48.4, "restricted": 49.8, "restrictedF1": 46.3, "binary": 63.5, "binaryF1": 63}},
      {"model": "Aug-WoW", "score": 69.2, "setting": "Oracle evidence", "metrics": {"macro": 69, "val": 70.4, "valF1": 70.4, "restricted": 69.7, "restrictedF1": 69, "binary": 80.6, "binaryF1": 78.8, "generated": 63.9, "generatedF1": 60.7, "written": 74.2, "writtenF1": 74}},
      {"model": "Aug-WoW", "score": 51.6, "setting": "Wiki evidence", "metrics": {"macro": 51.3, "val": 51.2, "valF1": 51.1, "restricted": 51.7, "restrictedF1": 50.5, "binary": 69, "binaryF1": 67.4}},
      {"model": "Aug-WoW", "score": 51.5, "setting": "DPR evidence", "metrics": {"macro": 50.2, "val": 50.4, "valF1": 49.6, "restricted": 52.8, "restrictedF1": 49.6, "binary": 68.2, "binaryF1": 67.3}},
      {"model": "Aug-WoW-noctx", "score": 68.1, "setting": "Oracle evidence", "metrics": {"macro": 68.1}},
      {"model": "Aug-WoW-noctx", "score": 52.4, "setting": "Wiki evidence", "metrics": {"macro": 52.3}},
      {"model": "Aug-WoW-noctx", "score": 52.4, "setting": "DPR evidence", "metrics": {"macro": 51.3}},
      {"model": "Aug-WoW-BertLarge", "score": 70.9, "setting": "Oracle evidence", "metrics": {"macro": 70.9}},
      {"model": "Aug-WoW-BertLarge", "score": 45.8, "setting": "Wiki evidence", "metrics": {"macro": 44.6}},
      {"model": "Aug-WoW-BertLarge", "score": 43.5, "setting": "DPR evidence", "metrics": {"macro": 39.1}},
      {"model": "Aug-WoW-claimonly", "score": 33.2, "setting": "No evidence", "metrics": {"macro": 28.9}},
    ];
    return checked(rows, 25);
  },
};
export default board;
