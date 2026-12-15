// UniGeo. Tables 2–4.
// We average calculation accuracy and top-10 proof accuracy with equal weight. A proof counts when the reference sequence occurs among ten candidates. All configurations train on both UniGeo tasks.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.emnlp-main.218.pdf';
const digest = 'ea2875c7a5b3658f4f0efb733f6c6d9d9167fa4370ff40c70e1c7eb0ad721607';
const board: Leaderboard = {
  benchmark: 'unigeo',
  static: 'paper',
  url: 'https://aclanthology.org/2022.emnlp-main.218/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "We average calculation accuracy and top-10 proof accuracy with equal weight. A proof counts when the reference sequence occurs among ten candidates. All configurations train on both UniGeo tasks.",
  parts: {
    "calculation": {"name": "Calculation accuracy", "unit": "%", "better": "higher"},
    "proving": {"name": "Top-10 proof accuracy", "unit": "%", "better": "higher"},
  },
  stats: {
    "angle": {"name": "Calculation, angle", "unit": "%", "better": "higher"},
    "length": {"name": "Calculation, length", "unit": "%", "better": "higher"},
    "parallel": {"name": "Top-10 proof accuracy, parallel", "unit": "%", "better": "higher"},
    "triangle": {"name": "Top-10 proof accuracy, triangle", "unit": "%", "better": "higher"},
    "quadrangle": {"name": "Top-10 proof accuracy, quadrangle", "unit": "%", "better": "higher"},
    "congruent": {"name": "Top-10 proof accuracy, congruent", "unit": "%", "better": "higher"},
    "similarity": {"name": "Top-10 proof accuracy, similarity", "unit": "%", "better": "higher"},
    "top1": {"name": "Top-1 proof accuracy", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "BERT2Prog + Diagram", "score": 50.05, "setting": "UniGeo training", "metrics": {"calculation": 52, "angle": 63.1, "length": 39.2, "proving": 48.1, "parallel": 15.4, "triangle": 48, "quadrangle": 31.7, "congruent": 49.5, "similarity": 75.1}},
      {"model": "NGS", "score": 49.65, "setting": "UniGeo training", "metrics": {"calculation": 51.9, "angle": 63.6, "length": 38.8, "proving": 47.4, "parallel": 11.2, "triangle": 46.9, "quadrangle": 31.3, "congruent": 48.3, "similarity": 77.6, "top1": 17.4}},
      {"model": "Geoformer", "score": 58.35, "setting": "UniGeo training", "metrics": {"calculation": 60.9, "angle": 72.2, "length": 48.8, "proving": 55.8, "parallel": 18.1, "triangle": 68.8, "quadrangle": 20.4, "congruent": 60.3, "similarity": 73.3, "top1": 50.2}},
      {"model": "Geoformer", "score": 59.45, "setting": "UniGeo training with MLM and MEP pretraining", "metrics": {"calculation": 62.5, "angle": 75.5, "length": 48.8, "proving": 56.4, "parallel": 19.4, "triangle": 69.4, "quadrangle": 20.4, "congruent": 60.3, "similarity": 75, "top1": 51.3}},
      {"model": "Geoformer", "score": 58.75, "setting": "UniGeo training with MLM pretraining", "metrics": {"calculation": 61.3, "proving": 56.2}},
      {"model": "Geoformer", "score": 58.95, "setting": "UniGeo training with MEP pretraining", "metrics": {"calculation": 61.8, "proving": 56.1}},
    ];
    return checked(rows, 6);
  },
};
export default board;
