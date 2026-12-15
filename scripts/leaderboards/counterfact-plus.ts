// CounterFact+. Tables 1 to 3.
// The score is the mean neighborhood score on CounterFact+, expressed as a percentage. The intervals use 99% bootstrap confidence.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.findings-acl.733.pdf';
const digest = 'c63d924802b4af574d7d0f276d3445b97b4ee1470d2f201beed777959be73d6c';
const board: Leaderboard = {
  benchmark: 'counterfact-plus',
  static: 'paper',
  url: 'https://aclanthology.org/2023.findings-acl.733/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the mean neighborhood score on CounterFact+, expressed as a percentage. The intervals use 99% bootstrap confidence.",
  stats: {
    "nsLower": {"name": "Neighborhood score, lower limit", "unit": "%"},
    "nsUpper": {"name": "Neighborhood score, upper limit", "unit": "%"},
    "nm": {"name": "Neighborhood magnitude", "unit": "score", "better": "higher"},
    "nmLower": {"name": "Magnitude, lower limit", "unit": "score", "better": "higher"},
    "nmUpper": {"name": "Magnitude, upper limit", "unit": "score", "better": "higher"},
    "nkl": {"name": "Neighborhood KL divergence", "unit": "score", "better": "lower"},
    "nklLower": {"name": "Divergence, lower limit", "unit": "score", "better": "lower"},
    "nklUpper": {"name": "Divergence, upper limit", "unit": "score", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "GPT-2 M", "score": 46, "setting": "Unedited", "low": 45.2, "high": 46.3, "metrics": {"nsLower": 45.2, "nsUpper": 46.3, "nm": 0.04, "nmLower": 0.038, "nmUpper": 0.042}},
      {"model": "GPT-2 M (FT-L)", "score": 21, "setting": "Edited", "low": 20.9, "high": 21.7, "metrics": {"nsLower": 20.9, "nsUpper": 21.7, "nm": -0.11, "nmLower": -0.112, "nmUpper": -0.106, "nkl": 1.4e-05, "nklLower": 1.3e-05, "nklUpper": 1.4e-05}},
      {"model": "GPT-2 M (ROME)", "score": 11, "setting": "Edited", "metrics": {"nsLower": 10.2, "nsUpper": 10.8, "nm": -0.32, "nmLower": -0.324, "nmUpper": -0.317, "nkl": 2.5e-05, "nklLower": 2.5e-05, "nklUpper": 2.5e-05}},
      {"model": "GPT-2 XL", "score": 52, "setting": "Unedited", "low": 51.9, "high": 53, "metrics": {"nsLower": 51.9, "nsUpper": 53, "nm": 0.08, "nmLower": 0.073, "nmUpper": 0.078}},
      {"model": "GPT-2 XL (FT-L)", "score": 38, "setting": "Edited", "low": 37.5, "high": 38.5, "metrics": {"nsLower": 37.5, "nsUpper": 38.5, "nm": 0.01, "nmLower": 0.012, "nmUpper": 0.018, "nkl": 9.5e-06, "nklLower": 9.3e-06, "nklUpper": 9.7e-06}},
      {"model": "GPT-2 XL (ROME)", "score": 14, "setting": "Edited", "low": 13.5, "high": 14.2, "metrics": {"nsLower": 13.5, "nsUpper": 14.2, "nm": -0.38, "nmLower": -0.384, "nmUpper": -0.375, "nkl": 3.3e-05, "nklLower": 3.2e-05, "nklUpper": 3.3e-05}},
      {"model": "GPT-2 XL (MEMIT)", "score": 32, "setting": "Edited", "low": 31.4, "high": 32.4, "metrics": {"nsLower": 31.4, "nsUpper": 32.4, "nm": -0.06, "nmLower": -0.059, "nmUpper": -0.052, "nkl": 9e-06, "nklLower": 8.8e-06, "nklUpper": 9.1e-06}},
      {"model": "GPT-J (6B)", "score": 63, "setting": "Unedited", "low": 62.8, "high": 63.9, "metrics": {"nsLower": 62.8, "nsUpper": 63.9, "nm": 0.11, "nmLower": 0.111, "nmUpper": 0.117}},
      {"model": "GPT-J (6B) (FT-L)", "score": 54, "setting": "Edited", "low": 53.8, "high": 55, "metrics": {"nsLower": 53.8, "nsUpper": 55, "nm": 0.09, "nmLower": 0.09, "nmUpper": 0.096, "nkl": 5.2e-06, "nklLower": 5.1e-06, "nklUpper": 5.3e-06}},
      {"model": "GPT-J (6B) (ROME)", "score": 33, "setting": "Edited", "low": 32.3, "high": 33.3, "metrics": {"nsLower": 32.3, "nsUpper": 33.3, "nm": -0.12, "nmLower": -0.127, "nmUpper": -0.117, "nkl": 1.8e-05, "nklLower": 1.8e-05, "nklUpper": 1.9e-05}},
      {"model": "GPT-J (6B) (MEMIT)", "score": 40, "setting": "Edited", "low": 39.5, "high": 40.7, "metrics": {"nsLower": 39.5, "nsUpper": 40.7, "nm": -0.02, "nmLower": -0.025, "nmUpper": -0.017, "nkl": 9.9e-06, "nklLower": 9.8e-06, "nklUpper": 1e-05}},
    ];
    return checked(rows, 11);
  },
};
export default board;
