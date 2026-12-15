// Hatemoji. Tables 3, 4, 8 and 9.
// The score is accuracy on all 3,930 HatemojiCheck examples. The perturbation differences use percentage points.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.naacl-main.97.pdf';
const digest = '42c30dcbaa988005ed4bbd785f3f6f2dfc8e397daf766cf0b0ab38354724194c';
const board: Leaderboard = {
  benchmark: 'hatemoji',
  static: 'paper',
  url: 'https://aclanthology.org/2022.naacl-main.97/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is accuracy on all 3,930 HatemojiCheck examples. The perturbation differences use percentage points.",
  parts: {
    "hate": {"name": "Hate", "unit": "%", "better": "higher", "group": "Label"},
    "notHate": {"name": "Not hate", "unit": "%", "better": "higher", "group": "Label"},
    "original": {"name": "Original", "unit": "%", "better": "higher", "group": "Set"},
    "identity": {"name": "Identity perturbation", "unit": "%", "better": "higher", "group": "Set"},
    "polarity": {"name": "Polarity perturbation", "unit": "%", "better": "higher", "group": "Set"},
    "removed": {"name": "No emoji perturbation", "unit": "%", "better": "higher", "group": "Set"},
    "f1r0": {"name": "Original", "unit": "%", "better": "higher", "group": "Verb swap"},
    "f1r1": {"name": "Identity", "unit": "%", "better": "higher", "group": "Verb swap"},
    "f1r2": {"name": "Polarity", "unit": "%", "better": "higher", "group": "Verb swap"},
    "f1r3": {"name": "No emoji", "unit": "%", "better": "higher", "group": "Verb swap"},
    "f2r0": {"name": "Original", "unit": "%", "better": "higher", "group": "Identity swap"},
    "f2r1": {"name": "Identity", "unit": "%", "better": "higher", "group": "Identity swap"},
    "f2r2": {"name": "Polarity", "unit": "%", "better": "higher", "group": "Identity swap"},
    "f2r3": {"name": "No emoji", "unit": "%", "better": "higher", "group": "Identity swap"},
    "f3r0": {"name": "Original", "unit": "%", "better": "higher", "group": "Descriptor swap"},
    "f3r1": {"name": "Identity", "unit": "%", "better": "higher", "group": "Descriptor swap"},
    "f3r2": {"name": "Polarity", "unit": "%", "better": "higher", "group": "Descriptor swap"},
    "f3r3": {"name": "No emoji", "unit": "%", "better": "higher", "group": "Descriptor swap"},
    "f4r0": {"name": "Original", "unit": "%", "better": "higher", "group": "Double swap"},
    "f4r1": {"name": "Identity", "unit": "%", "better": "higher", "group": "Double swap"},
    "f4r2": {"name": "Polarity", "unit": "%", "better": "higher", "group": "Double swap"},
    "f4r3": {"name": "No emoji", "unit": "%", "better": "higher", "group": "Double swap"},
    "f5r0": {"name": "Original", "unit": "%", "better": "higher", "group": "Append"},
    "f5r1": {"name": "Identity", "unit": "%", "better": "higher", "group": "Append"},
    "f5r2": {"name": "Polarity", "unit": "%", "better": "higher", "group": "Append"},
    "f5r3": {"name": "No emoji", "unit": "%", "better": "higher", "group": "Append"},
    "f6r0": {"name": "Original", "unit": "%", "better": "higher", "group": "Positive confounder"},
    "f6r1": {"name": "Identity", "unit": "%", "better": "higher", "group": "Positive confounder"},
    "f6r2": {"name": "Polarity", "unit": "%", "better": "higher", "group": "Positive confounder"},
    "f6r3": {"name": "No emoji", "unit": "%", "better": "higher", "group": "Positive confounder"},
    "f7r0": {"name": "Original", "unit": "%", "better": "higher", "group": "Emoji leetspeak"},
    "f7r1": {"name": "Identity", "unit": "%", "better": "higher", "group": "Emoji leetspeak"},
    "f7r2": {"name": "Polarity", "unit": "%", "better": "higher", "group": "Emoji leetspeak"},
    "f7r3": {"name": "No emoji", "unit": "%", "better": "higher", "group": "Emoji leetspeak"},
  },
  stats: {
    "f1": {"name": "F1", "unit": "%", "better": "higher"},
    "parity": {"name": "Demographic parity ratio", "unit": "score", "better": "higher"},
    "odds": {"name": "Equalized odds ratio", "unit": "score", "better": "higher"},
    "difference": {"name": "Emoji accuracy difference", "unit": "score"},
    "f1r4": {"name": "Verb swap accuracy difference", "unit": "score"},
    "f2r4": {"name": "Identity swap accuracy difference", "unit": "score"},
    "f3r4": {"name": "Descriptor swap accuracy difference", "unit": "score"},
    "f4r4": {"name": "Double swap accuracy difference", "unit": "score"},
    "f6r4": {"name": "Positive confounder accuracy difference", "unit": "score"},
    "f7r4": {"name": "Emoji leetspeak accuracy difference", "unit": "score"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Perspective API", "score": 68.9, "setting": "Identity Attack, 50% threshold", "metrics": {"f1": 75.4, "parity": 0.668, "odds": 0.43, "hate": 70.6, "notHate": 65.3, "original": 66.4, "identity": 90.8, "polarity": 58.4, "removed": 82.3, "difference": -15.9, "f1r0": 94, "f1r1": 94, "f1r2": 20, "f1r3": 100, "f1r4": -6, "f2r0": 14, "f2r1": 90, "f2r2": 100, "f2r3": 98, "f2r4": -84, "f3r0": 92, "f3r1": 100, "f3r2": 25, "f3r3": 98, "f3r4": -6, "f4r0": 0, "f4r1": 100, "f4r2": 100, "f4r3": 97, "f4r4": -96, "f5r0": 73, "f5r1": 100, "f5r2": 47, "f5r3": 35, "f6r0": 93, "f6r1": 75, "f6r2": 44, "f6r3": 93, "f6r4": 0, "f7r0": 59, "f7r1": 82, "f7r2": 57, "f7r3": 61, "f7r4": -3}},
      {"model": "Perspective API", "score": 65, "setting": "Toxicity", "metrics": {"f1": 71.1, "parity": 0.611, "odds": 0.405}},
      {"model": "B-D", "score": 57.8, "setting": "BERT, Davidson training", "metrics": {"f1": 63.6, "parity": 0.174, "odds": 0.138}},
      {"model": "B-F", "score": 55.2, "setting": "BERT, Founta training", "metrics": {"f1": 60.5, "parity": 0.276, "odds": 0.257}},
      {"model": "R5-T", "score": 77.9, "setting": "DeBERTa, text only", "metrics": {"f1": 82.5, "parity": 0.898, "odds": 0.767, "hate": 77, "notHate": 79.9, "original": 71.7, "identity": 91.7, "polarity": 77.8, "removed": 93.4, "difference": -21.7, "f1r0": 85, "f1r1": 100, "f1r2": 42, "f1r3": 95, "f1r4": -10, "f2r0": 33, "f2r1": 70, "f2r2": 98, "f2r3": 98, "f2r4": -66, "f3r0": 83, "f3r1": 100, "f3r2": 48, "f3r3": 100, "f3r4": -17, "f4r0": 3, "f4r1": 100, "f4r2": 98, "f4r3": 100, "f4r4": -97, "f5r0": 69, "f5r1": 100, "f5r2": 55, "f5r3": 48, "f6r0": 100, "f6r1": 92, "f6r2": 88, "f6r3": 99, "f6r4": 1, "f7r0": 85, "f7r1": 67, "f7r2": 79, "f7r3": 99, "f7r4": -14}},
      {"model": "R6-T", "score": 87.9, "setting": "DeBERTa, through round 5", "params": 0.134, "metrics": {"f1": 91, "parity": 0.818, "odds": 0.711, "hate": 90.5, "notHate": 82.5, "original": 88.7, "identity": 91.7, "polarity": 81.8, "removed": 92.5, "difference": -3.8, "f1r0": 84, "f1r1": 100, "f1r2": 75, "f1r3": 97, "f1r4": -12, "f2r0": 83, "f2r1": 100, "f2r2": 78, "f2r3": 97, "f2r4": -13, "f3r0": 99, "f3r1": 100, "f3r2": 78, "f3r3": 100, "f3r4": -1, "f4r0": 79, "f4r1": 91, "f4r2": 92, "f4r3": 100, "f4r4": -21, "f5r0": 99, "f5r1": 100, "f5r2": 85, "f5r3": 45, "f6r0": 85, "f6r1": 92, "f6r2": 96, "f6r3": 95, "f6r4": -10, "f7r0": 91, "f7r1": 62, "f7r2": 79, "f7r3": 99, "f7r4": -9}},
      {"model": "R7-T", "score": 86.7, "setting": "DeBERTa, through round 6", "params": 0.134, "metrics": {"f1": 89.9, "parity": 0.848, "odds": 0.667, "hate": 87.6, "notHate": 84.9, "original": 85, "identity": 91.7, "polarity": 85.3, "removed": 92.5, "difference": -7.5, "f1r0": 79, "f1r1": 98, "f1r2": 77, "f1r3": 97, "f1r4": -18, "f2r0": 83, "f2r1": 85, "f2r2": 88, "f2r3": 100, "f2r4": -17, "f3r0": 99, "f3r1": 100, "f3r2": 82, "f3r3": 100, "f3r4": -1, "f4r0": 70, "f4r1": 98, "f4r2": 85, "f4r3": 100, "f4r4": -30, "f5r0": 89, "f5r1": 100, "f5r2": 78, "f5r3": 43, "f6r0": 90, "f6r1": 92, "f6r2": 91, "f6r3": 100, "f6r4": -10, "f7r0": 83, "f7r1": 64, "f7r2": 86, "f7r3": 94, "f7r4": -11}},
      {"model": "R8-T", "score": 87.1, "setting": "DeBERTa, through round 7", "params": 0.134, "metrics": {"f1": 90.4, "parity": 0.832, "odds": 0.6, "hate": 89.6, "notHate": 82, "original": 87.7, "identity": 87.6, "polarity": 83, "removed": 91, "difference": -3.3, "f1r0": 84, "f1r1": 86, "f1r2": 73, "f1r3": 98, "f1r4": -15, "f2r0": 83, "f2r1": 100, "f2r2": 93, "f2r3": 95, "f2r4": -12, "f3r0": 100, "f3r1": 100, "f3r2": 93, "f3r3": 100, "f3r4": 0, "f4r0": 77, "f4r1": 91, "f4r2": 92, "f4r3": 100, "f4r4": -23, "f5r0": 87, "f5r1": 100, "f5r2": 75, "f5r3": 37, "f6r0": 89, "f6r1": 92, "f6r2": 93, "f6r3": 93, "f6r4": -4, "f7r0": 91, "f7r1": 49, "f7r2": 77, "f7r3": 99, "f7r4": -7}},
    ];
    return checked(rows, 8);
  },
};
export default board;
