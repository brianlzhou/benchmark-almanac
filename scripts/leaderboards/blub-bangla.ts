// BLUB. Tables 1 and 2.
// The reported BLUB Score combines sentiment, inference, named entity recognition and question answering.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.findings-naacl.98.pdf';
const digest = '2f11579b5c4e9f8ac345a97b6878e8640dbeb01bde570902482294371a727785';
const board: Leaderboard = {
  benchmark: 'blub-bangla',
  static: 'paper',
  url: 'https://aclanthology.org/2022.findings-naacl.98/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The reported BLUB Score combines sentiment, inference, named entity recognition and question answering.",
  parts: {
    "sc": {"name": "Sentiment macro F1", "unit": "%", "better": "higher"},
    "nli": {"name": "Inference accuracy", "unit": "%", "better": "higher"},
    "ner": {"name": "Named entity micro F1", "unit": "%", "better": "higher"},
    "qaEm": {"name": "Question answering exact match", "unit": "%", "better": "higher"},
    "qaF1": {"name": "Question answering F1", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "mBERT (English fine-tuning)", "score": 50.35, "setting": "Zero-shot cross-lingual transfer", "params": 0.18, "metrics": {"sc": 27.05, "nli": 62.22, "ner": 39.27, "qaEm": 59.01, "qaF1": 64.18}},
      {"model": "XLM-R (base) (English fine-tuning)", "score": 55.29, "setting": "Zero-shot cross-lingual transfer", "params": 0.27, "metrics": {"sc": 42.03, "nli": 72.18, "ner": 45.37, "qaEm": 55.03, "qaF1": 61.83}},
      {"model": "XLM-R (large) (English fine-tuning)", "score": 66.59, "setting": "Zero-shot cross-lingual transfer", "params": 0.55, "metrics": {"sc": 49.49, "nli": 78.13, "ner": 56.48, "qaEm": 71.13, "qaF1": 77.7}},
      {"model": "BanglishBERT (English fine-tuning)", "score": 66.14, "setting": "Zero-shot cross-lingual transfer", "params": 0.11, "metrics": {"sc": 48.39, "nli": 75.26, "ner": 55.56, "qaEm": 72.87, "qaF1": 78.63}},
      {"model": "mBERT (Bangla fine-tuning)", "score": 70.29, "setting": "Supervised fine-tuning", "params": 0.18, "trials": 3, "metrics": {"sc": 67.59, "nli": 75.13, "ner": 68.97, "qaEm": 67.12, "qaF1": 72.64}},
      {"model": "XLM-R (base) (Bangla fine-tuning)", "score": 72.82, "setting": "Supervised fine-tuning", "params": 0.27, "trials": 3, "metrics": {"sc": 69.54, "nli": 78.46, "ner": 73.32, "qaEm": 68.09, "qaF1": 74.27}},
      {"model": "XLM-R (large) (Bangla fine-tuning)", "score": 76.79, "setting": "Supervised fine-tuning", "params": 0.55, "trials": 3, "metrics": {"sc": 70.97, "nli": 82.4, "ner": 78.39, "qaEm": 73.15, "qaF1": 79.06}},
      {"model": "IndicBERT (Bangla fine-tuning)", "score": 61.59, "setting": "Supervised fine-tuning", "params": 0.018, "trials": 3, "metrics": {"sc": 68.41, "nli": 77.11, "ner": 54.13, "qaEm": 50.84, "qaF1": 57.47}},
      {"model": "sahajBERT (Bangla fine-tuning)", "score": 71.03, "setting": "Supervised fine-tuning", "params": 0.018, "trials": 3, "metrics": {"sc": 71.12, "nli": 76.92, "ner": 70.94, "qaEm": 65.48, "qaF1": 70.69}},
      {"model": "BanglishBERT (Bangla fine-tuning)", "score": 75.73, "setting": "Supervised fine-tuning", "params": 0.11, "trials": 3, "metrics": {"sc": 70.61, "nli": 80.95, "ner": 76.28, "qaEm": 72.43, "qaF1": 78.4}},
      {"model": "BanglaBERT (Bangla fine-tuning)", "score": 77.09, "setting": "Supervised fine-tuning", "params": 0.11, "trials": 3, "metrics": {"sc": 72.89, "nli": 82.8, "ner": 77.78, "qaEm": 72.63, "qaF1": 79.34}},
    ];
    return checked(rows, 11);
  },
};
export default board;
