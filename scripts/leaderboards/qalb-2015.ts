// QALB 2015. Official Tables 7 to 11, team reports and Kwon et al. Tables 3 to 5, 7 and 11.
// The score is the unweighted mean of the two official edit F1 scores, one for native-writer comments and one for learner essays. Each included system has results for both tracks.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/W15-3204.pdf';
const digest = '0101463562521abfc250c49f39c211572e5d13e128aff87a86d04ff263ce297e';
const board: Leaderboard = {
  benchmark: 'qalb-2015',
  static: 'paper',
  url: 'https://aclanthology.org/W15-3204/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the unweighted mean of the two official edit F1 scores, one for native-writer comments and one for learner essays. Each included system has results for both tracks.",
  parts: {
    "native": {"name": "Alj-test-2015, native writers", "unit": "%", "better": "higher"},
    "learner": {"name": "L2-test-2015, learners", "unit": "%", "better": "higher"},
  },
  stats: {
    "nativeP": {"name": "Native precision", "unit": "%", "better": "higher"},
    "nativeR": {"name": "Native recall", "unit": "%", "better": "higher"},
    "nativeRANK": {"name": "Native rank", "unit": "count", "better": "lower"},
    "nativepPunct": {"name": "Native precision, excluding punctuation", "unit": "%", "better": "higher"},
    "nativerPunct": {"name": "Native recall, excluding punctuation", "unit": "%", "better": "higher"},
    "nativefPunct": {"name": "Native F1, excluding punctuation", "unit": "%", "better": "higher"},
    "nativepAlif": {"name": "Native precision, excluding Alif/Ya errors", "unit": "%", "better": "higher"},
    "nativerAlif": {"name": "Native recall, excluding Alif/Ya errors", "unit": "%", "better": "higher"},
    "nativefAlif": {"name": "Native F1, excluding Alif/Ya errors", "unit": "%", "better": "higher"},
    "nativepBoth": {"name": "Native precision, excluding both error types", "unit": "%", "better": "higher"},
    "nativerBoth": {"name": "Native recall, excluding both error types", "unit": "%", "better": "higher"},
    "nativefBoth": {"name": "Native F1, excluding both error types", "unit": "%", "better": "higher"},
    "learnerP": {"name": "Learner precision", "unit": "%", "better": "higher"},
    "learnerR": {"name": "Learner recall", "unit": "%", "better": "higher"},
    "learnerRANK": {"name": "Learner rank", "unit": "count", "better": "lower"},
    "learnerpPunct": {"name": "Learner precision, excluding punctuation", "unit": "%", "better": "higher"},
    "learnerrPunct": {"name": "Learner recall, excluding punctuation", "unit": "%", "better": "higher"},
    "learnerfPunct": {"name": "Learner F1, excluding punctuation", "unit": "%", "better": "higher"},
    "learnerpAlif": {"name": "Learner precision, excluding Alif/Ya errors", "unit": "%", "better": "higher"},
    "learnerrAlif": {"name": "Learner recall, excluding Alif/Ya errors", "unit": "%", "better": "higher"},
    "learnerfAlif": {"name": "Learner F1, excluding Alif/Ya errors", "unit": "%", "better": "higher"},
    "learnerpBoth": {"name": "Learner precision, excluding both error types", "unit": "%", "better": "higher"},
    "learnerrBoth": {"name": "Learner recall, excluding both error types", "unit": "%", "better": "higher"},
    "learnerfBoth": {"name": "Learner F1, excluding both error types", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "CUFE", "score": 54.28, "setting": "Arabic error correction system", "metrics": {"native": 72.87, "nativeP": 88.85, "nativeR": 61.76, "nativeRANK": 1, "nativepPunct": 85.8, "nativerPunct": 77.98, "nativefPunct": 81.7, "nativepAlif": 84.25, "nativerAlif": 43.29, "nativefAlif": 57.19, "nativepBoth": 80.12, "nativerBoth": 58.24, "nativefBoth": 67.45, "learner": 35.69, "learnerP": 70.92, "learnerR": 23.85, "learnerRANK": 4, "learnerpPunct": 65.05, "learnerrPunct": 28.43, "learnerfPunct": 39.57, "learnerpAlif": 65.68, "learnerrAlif": 16.46, "learnerfAlif": 26.32, "learnerpBoth": 58.28, "learnerrBoth": 17.83, "learnerfBoth": 27.31}},
      {"model": "UMMU-1", "score": 56.15, "setting": "MADAMIRA, character SMT, then word SMT", "metrics": {"native": 71.1, "nativeP": 70.28, "nativeR": 71.93, "nativeRANK": 2, "nativepPunct": 82.98, "nativerPunct": 80.98, "nativefPunct": 81.97, "nativepAlif": 56.46, "nativerAlif": 58.09, "nativefAlif": 57.26, "nativepBoth": 73.09, "nativerBoth": 61.44, "nativefBoth": 66.76, "learner": 41.2, "learnerP": 54.12, "learnerR": 33.26, "learnerRANK": 1, "learnerpPunct": 57.32, "learnerrPunct": 30.49, "learnerfPunct": 39.81, "learnerpAlif": 47.45, "learnerrAlif": 26.15, "learnerfAlif": 33.72, "learnerpBoth": 48.79, "learnerrBoth": 18.98, "learnerfBoth": 27.32}},
      {"model": "GWU", "score": 51.895, "setting": "GWU-HASP-2015", "metrics": {"native": 70.92, "nativeP": 74.69, "nativeR": 67.51, "nativeRANK": 3, "nativepPunct": 81.12, "nativerPunct": 76.6, "nativefPunct": 78.79, "nativepAlif": 61.15, "nativerAlif": 52.32, "nativefAlif": 56.39, "nativepBoth": 67.8, "nativerBoth": 54.86, "nativefBoth": 60.65, "learner": 32.87, "learnerP": 55.66, "learnerR": 23.32, "learnerRANK": 5, "learnerpPunct": 54.39, "learnerrPunct": 22.6, "learnerfPunct": 31.93, "learnerpAlif": 45.27, "learnerrAlif": 15.63, "learnerfAlif": 23.24, "learnerpBoth": 38.28, "learnerrBoth": 10.76, "learnerfBoth": 16.79}},
      {"model": "UMMU-2", "score": 54.295, "setting": "Character SMT without combination", "metrics": {"native": 70.01, "nativeP": 72.69, "nativeR": 67.52, "nativeRANK": 4, "learner": 38.58, "learnerP": 55.83, "learnerR": 29.47, "learnerRANK": 3}},
      {"model": "QCMUQ", "score": 53.51, "setting": "Morph, CBMT, rules and EFST", "metrics": {"native": 68.12, "nativeP": 71.39, "nativeR": 65.13, "nativeRANK": 6, "nativepPunct": 75.89, "nativerPunct": 76.29, "nativefPunct": 76.09, "nativepAlif": 56.45, "nativerAlif": 48.73, "nativefAlif": 52.31, "nativepBoth": 59.05, "nativerBoth": 54.77, "nativefBoth": 56.83, "learner": 38.9, "learnerP": 50.37, "learnerR": 31.68, "learnerRANK": 2, "learnerpPunct": 55.17, "learnerrPunct": 27.6, "learnerfPunct": 36.79, "learnerpAlif": 43.25, "learnerrAlif": 24.53, "learnerfAlif": 31.31, "learnerpBoth": 44.74, "learnerrBoth": 15.85, "learnerfBoth": 23.4}},
      {"model": "ARIB-2", "score": 44.69, "setting": "Hybrid cascade, run 2", "metrics": {"native": 58.52, "nativeP": 67.56, "nativeR": 51.61, "nativeRANK": 11, "learner": 30.86, "learnerP": 50.08, "learnerR": 22.3, "learnerRANK": 7}},
      {"model": "SAHSOH", "score": 39.545, "setting": "Rule-based correction with corpus-specific lists", "metrics": {"native": 53.97, "nativeP": 81.88, "nativeR": 40.24, "nativeRANK": 12, "nativepPunct": 83.85, "nativerPunct": 55.65, "nativefPunct": 66.9, "nativepAlif": 71.44, "nativerAlif": 24.78, "nativefAlif": 36.79, "nativepBoth": 79.86, "nativerBoth": 41.45, "nativefBoth": 54.57, "learner": 25.12, "learnerP": 59.75, "learnerR": 15.9, "learnerRANK": 10, "learnerpPunct": 58.95, "learnerrPunct": 21.7, "learnerfPunct": 31.72, "learnerpAlif": 48.82, "learnerrAlif": 9.37, "learnerfAlif": 15.73, "learnerpBoth": 49.23, "learnerrBoth": 12.69, "learnerfBoth": 20.18}},
      {"model": "MADAMIRA", "score": 36.845, "setting": "Morphological analyzer corrections", "metrics": {"native": 53.39, "nativeP": 80.32, "nativeR": 39.98, "learner": 20.3, "learnerP": 45.24, "learnerR": 13.09}},
    ];
    return checked(rows, 8);
  },
};
export default board;
