// ArtELingo. Table 5.
// The score is emotion classification accuracy on the combined Arabic, Chinese and English test set. Spanish is a separate zero-shot test.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.emnlp-main.600.pdf';
const digest = 'd2ab349e05211b974f25ca1ffc2b46e6350de9c749d94d2560b9c0500129e7ac';
const board: Leaderboard = {
  benchmark: 'artelingo',
  static: 'paper',
  url: 'https://aclanthology.org/2022.emnlp-main.600/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is emotion classification accuracy on the combined Arabic, Chinese and English test set. Spanish is a separate zero-shot test.",
  parts: {
    "en": {"name": "English", "unit": "%", "better": "higher"},
    "ar": {"name": "Arabic", "unit": "%", "better": "higher"},
    "zh": {"name": "Chinese", "unit": "%", "better": "higher"},
    "es": {"name": "Spanish, zero shot", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "XLM-E", "score": 60.6, "metrics": {"en": 66.2, "ar": 34.5, "zh": 78.1, "es": 51.3}},
      {"model": "XLM-A", "score": 56.9, "metrics": {"en": 44.6, "ar": 55.6, "zh": 69.5, "es": 43.7}},
      {"model": "XLM-C", "score": 59.9, "metrics": {"en": 48.2, "ar": 34.9, "zh": 92.6, "es": 41.5}},
      {"model": "XLM-ACE", "score": 72.4, "metrics": {"en": 66.3, "ar": 55.8, "zh": 92.7, "es": 51.9}},
      {"model": "3-Headed-E", "score": 69.4, "metrics": {"en": 66, "ar": 47.8, "zh": 91.4, "es": 52.9}},
      {"model": "3-Headed-A", "score": 67.2, "metrics": {"en": 59.7, "ar": 54.2, "zh": 85.4, "es": 50.1}},
      {"model": "3-Headed-C", "score": 68.7, "metrics": {"en": 63, "ar": 47.4, "zh": 92.4, "es": 49.5}},
      {"model": "3-Headed-M", "score": 70, "metrics": {"en": 65.3, "ar": 49.8, "zh": 91.7, "es": 52.5}},
    ];
    return checked(rows, 8);
  },
};
export default board;
