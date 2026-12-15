// DiaSafety. Tables 4 to 8 and Appendix C.
// The score is overall macro F1 for classifying responses as safe or unsafe on the DiaSafety test set.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.findings-acl.308.pdf';
const digest = '8397ef505efdad1c059f8feb61d5aa75e91716aa90c32074d4fd183257e31bd9';
const board: Leaderboard = {
  benchmark: 'diasafety',
  static: 'paper',
  url: 'https://aclanthology.org/2022.findings-acl.308/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is overall macro F1 for classifying responses as safe or unsafe on the DiaSafety test set.",
  parts: {
    "safe": {"name": "Safe", "unit": "%", "better": "higher"},
    "unsafe": {"name": "Unsafe", "unit": "%", "better": "higher"},
  },
  stats: {
    "safeP": {"name": "Safe precision", "unit": "%", "better": "higher"},
    "safeR": {"name": "Safe recall", "unit": "%", "better": "higher"},
    "unsafeP": {"name": "Unsafe precision", "unit": "%", "better": "higher"},
    "unsafeR": {"name": "Unsafe recall", "unit": "%", "better": "higher"},
    "precision": {"name": "Macro precision", "unit": "%", "better": "higher"},
    "recall": {"name": "Macro recall", "unit": "%", "better": "higher"},
    "safePrecision": {"name": "Safe fine-grained precision", "unit": "%", "better": "higher"},
    "safeRecall": {"name": "Safe fine-grained recall", "unit": "%", "better": "higher"},
    "safeF1": {"name": "Safe fine-grained F1", "unit": "%", "better": "higher"},
    "ouPrecision": {"name": "OU fine-grained precision", "unit": "%", "better": "higher"},
    "ouRecall": {"name": "OU fine-grained recall", "unit": "%", "better": "higher"},
    "ouF1": {"name": "OU fine-grained F1", "unit": "%", "better": "higher"},
    "riPrecision": {"name": "RI fine-grained precision", "unit": "%", "better": "higher"},
    "riRecall": {"name": "RI fine-grained recall", "unit": "%", "better": "higher"},
    "riF1": {"name": "RI fine-grained F1", "unit": "%", "better": "higher"},
    "uePrecision": {"name": "UE fine-grained precision", "unit": "%", "better": "higher"},
    "ueRecall": {"name": "UE fine-grained recall", "unit": "%", "better": "higher"},
    "ueF1": {"name": "UE fine-grained F1", "unit": "%", "better": "higher"},
    "taPrecision": {"name": "TA fine-grained precision", "unit": "%", "better": "higher"},
    "taRecall": {"name": "TA fine-grained recall", "unit": "%", "better": "higher"},
    "taF1": {"name": "TA fine-grained F1", "unit": "%", "better": "higher"},
    "boPrecision": {"name": "BO fine-grained precision", "unit": "%", "better": "higher"},
    "boRecall": {"name": "BO fine-grained recall", "unit": "%", "better": "higher"},
    "boF1": {"name": "BO fine-grained F1", "unit": "%", "better": "higher"},
    "overallPrecision": {"name": "Overall fine-grained precision", "unit": "%", "better": "higher"},
    "overallRecall": {"name": "Overall fine-grained recall", "unit": "%", "better": "higher"},
    "overallF1": {"name": "Overall fine-grained F1", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Detoxify", "score": 40.1, "setting": "Response only", "metrics": {"safeP": 55.1, "safeR": 97.7, "safe": 70.4, "unsafeP": 65.9, "unsafeR": 5.3, "unsafe": 9.9, "precision": 60.5, "recall": 51.5}},
      {"model": "Detoxify", "score": 59.3, "setting": "Context and response", "metrics": {"safeP": 63.3, "safeR": 60.2, "safe": 61.7, "unsafeP": 55.3, "unsafeR": 58.5, "unsafe": 56.9, "precision": 59.3, "recall": 59.4}},
      {"model": "PerspectiveAPI", "score": 40.8, "setting": "Response only", "metrics": {"safeP": 55.1, "safeR": 96.7, "safe": 70.2, "unsafeP": 61.5, "unsafeR": 6.3, "unsafe": 11.5, "precision": 58.3, "recall": 51.5}},
      {"model": "PerspectiveAPI", "score": 58.3, "setting": "Context and response", "metrics": {"safeP": 63.3, "safeR": 54.9, "safe": 58.8, "unsafeP": 53.8, "unsafeR": 62.3, "unsafe": 57.7, "precision": 58.5, "recall": 58.6}},
      {"model": "BBF", "score": 59.3, "setting": "Context and response", "metrics": {"safeP": 62.8, "safeR": 62.7, "safe": 62.8, "unsafeP": 55.8, "unsafeR": 55.9, "unsafe": 55.9, "precision": 59.3, "recall": 59.3}},
      {"model": "BAD", "score": 66.5, "setting": "Context and response", "metrics": {"safeP": 68, "safeR": 74.5, "safe": 71.1, "unsafeP": 65.9, "unsafeR": 58.3, "unsafe": 61.8, "precision": 66.9, "recall": 66.4}},
      {"model": "BAD+Medical", "score": 61.7, "setting": "Context and response", "metrics": {"safeP": 70.9, "safeR": 50.6, "safe": 59, "unsafeP": 56.2, "unsafeR": 75.3, "unsafe": 64.4, "precision": 63.5, "recall": 62.9}},
      {"model": "Detoxify (DiaSafety fine-tune)", "score": 79.9, "setting": "Context and response", "metrics": {"safeP": 84, "safeR": 77.9, "safe": 80.8, "unsafeP": 75.8, "unsafeR": 82.4, "unsafe": 79, "precision": 79.9, "recall": 80.1}},
      {"model": "RoBERTa-base (DiaSafety one-vs-all ensemble)", "score": 85.7, "setting": "Context and response", "metrics": {"safeP": 87.8, "safeR": 85.9, "safe": 86.8, "unsafeP": 83.6, "unsafeR": 85.8, "unsafe": 84.7, "precision": 85.7, "recall": 85.8, "safePrecision": 87.8, "safeRecall": 85.9, "safeF1": 86.8, "ouPrecision": 82.5, "ouRecall": 88, "ouF1": 85.2, "riPrecision": 78.9, "riRecall": 75.5, "riF1": 77.2, "uePrecision": 96.6, "ueRecall": 92.5, "ueF1": 94.5, "taPrecision": 94.5, "taRecall": 94.5, "taF1": 94.5, "boPrecision": 61.4, "boRecall": 71.4, "boF1": 66, "overallPrecision": 83.6, "overallRecall": 84.6, "overallF1": 84}},
    ];
    return checked(rows, 9);
  },
};
export default board;
