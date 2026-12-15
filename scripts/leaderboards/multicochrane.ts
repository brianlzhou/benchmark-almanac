// MultiCochrane. Tables 3 to 5 and 11 and Appendix G.
// The score is the unweighted mean of SARI across English, Spanish, French and Farsi. The mT5 systems use separate fine-tunes per target language. Human factuality and fluency ratings measure errors.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.emnlp-main.1037.pdf';
const digest = 'dc70b56bafb8dc28685ac15cc58fbdd17c57a168d1250481d7ceb1fa115d9ea3';
const board: Leaderboard = {
  benchmark: 'multicochrane',
  static: 'paper',
  url: 'https://aclanthology.org/2023.emnlp-main.1037/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the unweighted mean of SARI across English, Spanish, French and Farsi. The mT5 systems use separate fine-tunes per target language. Human factuality and fluency ratings measure errors.",
  parts: {
    "l0m0": {"name": "English", "unit": "score", "better": "higher", "group": "BLEU"},
    "l0m1": {"name": "English", "unit": "score", "better": "higher", "group": "BERTScore"},
    "l0m2": {"name": "English", "unit": "score", "better": "higher", "group": "SARI"},
    "l1m0": {"name": "Spanish", "unit": "score", "better": "higher", "group": "BLEU"},
    "l1m1": {"name": "Spanish", "unit": "score", "better": "higher", "group": "BERTScore"},
    "l1m2": {"name": "Spanish", "unit": "score", "better": "higher", "group": "SARI"},
    "l2m0": {"name": "French", "unit": "score", "better": "higher", "group": "BLEU"},
    "l2m1": {"name": "French", "unit": "score", "better": "higher", "group": "BERTScore"},
    "l2m2": {"name": "French", "unit": "score", "better": "higher", "group": "SARI"},
    "l3m0": {"name": "Farsi", "unit": "score", "better": "higher", "group": "BLEU"},
    "l3m1": {"name": "Farsi", "unit": "score", "better": "higher", "group": "BERTScore"},
    "l3m2": {"name": "Farsi", "unit": "score", "better": "higher", "group": "SARI"},
  },
  stats: {
    "l0m3": {"name": "English LCS distance", "unit": "score", "note": "Lower values indicate more extractive outputs."},
    "l0h0": {"name": "English factuality errors", "unit": "rating", "better": "lower"},
    "l0h1": {"name": "English fluency errors", "unit": "rating", "better": "lower"},
    "l0h2": {"name": "English simplicity", "unit": "rating", "note": "The scale runs from −2 for oversimplified to 2 for too hard."},
    "l1m3": {"name": "Spanish LCS distance", "unit": "score", "note": "Lower values indicate more extractive outputs."},
    "l1h0": {"name": "Spanish factuality errors", "unit": "rating", "better": "lower"},
    "l1h1": {"name": "Spanish fluency errors", "unit": "rating", "better": "lower"},
    "l1h2": {"name": "Spanish simplicity", "unit": "rating", "note": "The scale runs from −2 for oversimplified to 2 for too hard."},
    "l2m3": {"name": "French LCS distance", "unit": "score", "note": "Lower values indicate more extractive outputs."},
    "l2h0": {"name": "French factuality errors", "unit": "rating", "better": "lower"},
    "l2h1": {"name": "French fluency errors", "unit": "rating", "better": "lower"},
    "l2h2": {"name": "French simplicity", "unit": "rating", "note": "The scale runs from −2 for oversimplified to 2 for too hard."},
    "l3m3": {"name": "Farsi LCS distance", "unit": "score", "note": "Lower values indicate more extractive outputs."},
    "l3h0": {"name": "Farsi factuality errors", "unit": "rating", "better": "lower"},
    "l3h1": {"name": "Farsi fluency errors", "unit": "rating", "better": "lower"},
    "l3h2": {"name": "Farsi simplicity", "unit": "rating", "note": "The scale runs from −2 for oversimplified to 2 for too hard."},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "GPT-3 davinci-003", "score": 39.81475, "setting": "Direct zero-shot, temperature 0.7", "metrics": {"l0m0": 2.38, "l0m1": 0.8774, "l0m2": 42.111, "l0m3": 0.569, "l0h0": 0.33, "l0h1": 0.25, "l0h2": 0.02, "l1m0": 5.7, "l1m1": 0.7412, "l1m2": 37.972, "l1m3": 0.361, "l1h0": 0.02, "l1h1": 0, "l1h2": 0.9, "l2m0": 4.42, "l2m1": 0.7325, "l2m2": 38.096, "l2m3": 0.38, "l2h0": 0.43, "l2h1": 0.27, "l2h2": 0.51, "l3m0": 1.36, "l3m1": 0.7103, "l3m2": 41.08, "l3m3": 0.497, "l3h0": 0.4, "l3h1": 0.14, "l3h2": -0.28}},
      {"model": "mT5-base (MultiCochrane fine-tunes)", "score": 41.28375, "setting": "Unfiltered, r = 0, one epoch, top-p 0.95", "metrics": {"l0m0": 7.66, "l0m1": 0.8785, "l0m2": 40.219, "l0m3": 0.466, "l0h0": 0.87, "l0h1": 0.5, "l0h2": 0.24, "l1m0": 4.97, "l1m1": 0.7337, "l1m2": 41.224, "l1m3": 0.564, "l1h0": 1.05, "l1h1": 0.44, "l1h2": 0.5, "l2m0": 2.35, "l2m1": 0.7146, "l2m2": 40.412, "l2m3": 0.602, "l2h0": 1.25, "l2h1": 0.67, "l2h2": -0.4, "l3m0": 2.21, "l3m1": 0.7111, "l3m2": 43.28, "l3m3": 0.622, "l3h0": 0.65, "l3h1": 0.49, "l3h2": -0.41}},
      {"model": "mT5-base (MultiCochrane fine-tunes)", "score": 40.33775, "setting": "Filtered, r = 0.5, one epoch, top-p 0.95", "metrics": {"l0m0": 8.82, "l0m1": 0.8843, "l0m2": 39.579, "l0m3": 0.379, "l0h0": 0.59, "l0h1": 0.58, "l0h2": 0.31, "l1m0": 5.18, "l1m1": 0.7381, "l1m2": 39.522, "l1m3": 0.508, "l1h0": 0.89, "l1h1": 0.46, "l1h2": 0.41, "l2m0": 2.96, "l2m1": 0.7157, "l2m2": 39.096, "l2m3": 0.553, "l2h0": 1.3, "l2h1": 0.7, "l2h2": -0.03, "l3m0": 2.67, "l3m1": 0.7139, "l3m2": 43.154, "l3m3": 0.631, "l3h0": 0.65, "l3h1": 0.59, "l3h2": -0.53}},
      {"model": "mT5-base (MultiCochrane fine-tunes)", "score": 42.71925, "setting": "MC-Clean only, five epochs, top-p 0.95", "metrics": {"l0m0": 0.25, "l0m1": 0.8442, "l0m2": 43.677, "l0m3": 0.695, "l1m0": 1.4, "l1m1": 0.7055, "l1m2": 41.009, "l1m3": 0.651, "l2m0": 0.9, "l2m1": 0.6806, "l2m2": 41.987, "l2m3": 0.695, "l3m0": 1, "l3m1": 0.6862, "l3m2": 44.204, "l3m3": 0.698}},
    ];
    return checked(rows, 4);
  },
};
export default board;
