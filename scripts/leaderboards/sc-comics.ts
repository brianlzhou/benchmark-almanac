// SC-CoMIcs. Sections 5.1 and 5.2, Tables 4 and 5.
// The score is the mean micro F1 across ten folds, expressed as a percentage. The system excludes inner nested entities and uses frozen uncased SciBERT embeddings with a trained BiLSTM and CRF.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.lrec-1.834.pdf';
const digest = '98a9cfec53f36415704831b96fa30b4e6c1f4d3e474ace18c238e41ebfb6ebf4';
const board: Leaderboard = {
  benchmark: 'sc-comics',
  static: 'paper',
  url: 'https://aclanthology.org/2020.lrec-1.834/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the mean micro F1 across ten folds, expressed as a percentage. The system excludes inner nested entities and uses frozen uncased SciBERT embeddings with a trained BiLSTM and CRF.",
  parts: {
    "p0": {"name": "Characterization", "unit": "%", "better": "higher", "group": "Category Precision"},
    "r0": {"name": "Characterization", "unit": "%", "better": "higher", "group": "Category Recall"},
    "f0": {"name": "Characterization", "unit": "%", "better": "higher", "group": "Category F1"},
    "p1": {"name": "Material", "unit": "%", "better": "higher", "group": "Category Precision"},
    "r1": {"name": "Material", "unit": "%", "better": "higher", "group": "Category Recall"},
    "f1": {"name": "Material", "unit": "%", "better": "higher", "group": "Category F1"},
    "p2": {"name": "Property", "unit": "%", "better": "higher", "group": "Category Precision"},
    "r2": {"name": "Property", "unit": "%", "better": "higher", "group": "Category Recall"},
    "f2": {"name": "Property", "unit": "%", "better": "higher", "group": "Category F1"},
    "p3": {"name": "Element", "unit": "%", "better": "higher", "group": "Category Precision"},
    "r3": {"name": "Element", "unit": "%", "better": "higher", "group": "Category Recall"},
    "f3": {"name": "Element", "unit": "%", "better": "higher", "group": "Category F1"},
    "p4": {"name": "Doping", "unit": "%", "better": "higher", "group": "Category Precision"},
    "r4": {"name": "Doping", "unit": "%", "better": "higher", "group": "Category Recall"},
    "f4": {"name": "Doping", "unit": "%", "better": "higher", "group": "Category F1"},
    "p5": {"name": "Process", "unit": "%", "better": "higher", "group": "Category Precision"},
    "r5": {"name": "Process", "unit": "%", "better": "higher", "group": "Category Recall"},
    "f5": {"name": "Process", "unit": "%", "better": "higher", "group": "Category F1"},
    "p6": {"name": "Value", "unit": "%", "better": "higher", "group": "Category Precision"},
    "r6": {"name": "Value", "unit": "%", "better": "higher", "group": "Category Recall"},
    "f6": {"name": "Value", "unit": "%", "better": "higher", "group": "Category F1"},
    "foldP1": {"name": "Fold 1", "unit": "%", "better": "higher", "group": "Fold precision"},
    "foldR1": {"name": "Fold 1", "unit": "%", "better": "higher", "group": "Fold recall"},
    "foldF1": {"name": "Fold 1", "unit": "%", "better": "higher", "group": "Fold F1"},
    "foldP2": {"name": "Fold 2", "unit": "%", "better": "higher", "group": "Fold precision"},
    "foldR2": {"name": "Fold 2", "unit": "%", "better": "higher", "group": "Fold recall"},
    "foldF2": {"name": "Fold 2", "unit": "%", "better": "higher", "group": "Fold F1"},
    "foldP3": {"name": "Fold 3", "unit": "%", "better": "higher", "group": "Fold precision"},
    "foldR3": {"name": "Fold 3", "unit": "%", "better": "higher", "group": "Fold recall"},
    "foldF3": {"name": "Fold 3", "unit": "%", "better": "higher", "group": "Fold F1"},
    "foldP4": {"name": "Fold 4", "unit": "%", "better": "higher", "group": "Fold precision"},
    "foldR4": {"name": "Fold 4", "unit": "%", "better": "higher", "group": "Fold recall"},
    "foldF4": {"name": "Fold 4", "unit": "%", "better": "higher", "group": "Fold F1"},
    "foldP5": {"name": "Fold 5", "unit": "%", "better": "higher", "group": "Fold precision"},
    "foldR5": {"name": "Fold 5", "unit": "%", "better": "higher", "group": "Fold recall"},
    "foldF5": {"name": "Fold 5", "unit": "%", "better": "higher", "group": "Fold F1"},
    "foldP6": {"name": "Fold 6", "unit": "%", "better": "higher", "group": "Fold precision"},
    "foldR6": {"name": "Fold 6", "unit": "%", "better": "higher", "group": "Fold recall"},
    "foldF6": {"name": "Fold 6", "unit": "%", "better": "higher", "group": "Fold F1"},
    "foldP7": {"name": "Fold 7", "unit": "%", "better": "higher", "group": "Fold precision"},
    "foldR7": {"name": "Fold 7", "unit": "%", "better": "higher", "group": "Fold recall"},
    "foldF7": {"name": "Fold 7", "unit": "%", "better": "higher", "group": "Fold F1"},
    "foldP8": {"name": "Fold 8", "unit": "%", "better": "higher", "group": "Fold precision"},
    "foldR8": {"name": "Fold 8", "unit": "%", "better": "higher", "group": "Fold recall"},
    "foldF8": {"name": "Fold 8", "unit": "%", "better": "higher", "group": "Fold F1"},
    "foldP9": {"name": "Fold 9", "unit": "%", "better": "higher", "group": "Fold precision"},
    "foldR9": {"name": "Fold 9", "unit": "%", "better": "higher", "group": "Fold recall"},
    "foldF9": {"name": "Fold 9", "unit": "%", "better": "higher", "group": "Fold F1"},
    "foldP10": {"name": "Fold 10", "unit": "%", "better": "higher", "group": "Fold precision"},
    "foldR10": {"name": "Fold 10", "unit": "%", "better": "higher", "group": "Fold recall"},
    "foldF10": {"name": "Fold 10", "unit": "%", "better": "higher", "group": "Fold F1"},
  },
  stats: {
    "precision": {"name": "Micro precision", "unit": "%", "better": "higher"},
    "recall": {"name": "Micro recall", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "SciBERT NER (uncased, BiLSTM–CRF)", "score": 76.8, "setting": "Frozen embeddings, IOB2 tagging, 10-fold cross-validation", "metrics": {"precision": 78.4, "recall": 75.4, "p0": 78, "r0": 77.1, "f0": 77.4, "p1": 75.2, "r1": 73.8, "f1": 74.3, "p2": 73.4, "r2": 68.9, "f2": 71.1, "p3": 84.2, "r3": 86.9, "f3": 85.5, "p4": 96, "r4": 96.4, "f4": 96.1, "p5": 73.9, "r5": 72.9, "f5": 73.3, "p6": 80.7, "r6": 63.5, "f6": 70.9, "foldP1": 79.3, "foldR1": 75.2, "foldF1": 77.2, "foldP2": 70.6, "foldR2": 71.4, "foldF2": 71, "foldP3": 72.1, "foldR3": 75.4, "foldF3": 73.7, "foldP4": 78.8, "foldR4": 75.6, "foldF4": 77.2, "foldP5": 80.9, "foldR5": 77.8, "foldF5": 79.3, "foldP6": 80.6, "foldR6": 75.1, "foldF6": 77.8, "foldP7": 78.6, "foldR7": 73.4, "foldF7": 75.9, "foldP8": 80.9, "foldR8": 75.7, "foldF8": 78.2, "foldP9": 81.7, "foldR9": 77.8, "foldF9": 79.7, "foldP10": 80.9, "foldR10": 76.1, "foldF10": 78.4}},
    ];
    return checked(rows, 1);
  },
};
export default board;
