// Materials Science Procedural Text Corpus. Swarup et al., Tables 1 to 4 and Appendix A.1.
// The score is micro F1 on the MSPT supervised relation extraction test. Models receive gold entity mentions. The evaluation excludes cross-sentence relations.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.findings-emnlp.270.pdf';
const digest = 'a61071b2f887c80466738d11d49f5b2b9fbfc129317cf7e325b4d64378430b37';
const board: Leaderboard = {
  benchmark: 'materials-science-procedural-text-corpus',
  static: 'paper',
  url: 'https://aclanthology.org/2020.findings-emnlp.270/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is micro F1 on the MSPT supervised relation extraction test. Models receive gold entity mentions. The evaluation excludes cross-sentence relations.",
  host: "Swarup et al.",
  parts: {
    "participant": {"name": "Participant", "unit": "%", "better": "higher", "group": "Relation"},
    "amount": {"name": "Amount", "unit": "%", "better": "higher", "group": "Relation"},
    "precursor": {"name": "Precursor", "unit": "%", "better": "higher", "group": "Relation"},
    "condition": {"name": "Condition", "unit": "%", "better": "higher", "group": "Relation"},
    "target": {"name": "Target", "unit": "%", "better": "higher", "group": "Relation"},
    "type": {"name": "Type", "unit": "%", "better": "higher", "group": "Relation"},
  },
  stats: {
    "precision": {"name": "Precision", "unit": "%", "better": "higher"},
    "recall": {"name": "Recall", "unit": "%", "better": "higher"},
    "devPrecision": {"name": "Development precision", "unit": "%", "better": "higher"},
    "devRecall": {"name": "Development recall", "unit": "%", "better": "higher"},
    "devF1": {"name": "Development F1", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "CopyGen", "score": 69.11, "setting": "100% training data", "metrics": {"precision": 66.33, "recall": 72.14, "devPrecision": 66.45, "devRecall": 72.49, "devF1": 69.34}},
      {"model": "Global Model", "score": 68.75, "setting": "100% training data", "metrics": {"precision": 66.93, "recall": 70.66, "devPrecision": 67.22, "devRecall": 69.95, "devF1": 68.56, "participant": 61.09, "amount": 77.53, "precursor": 58.99, "condition": 20.1, "target": 50.85, "type": 80}},
      {"model": "Global Model", "score": 48.87, "setting": "5% training data"},
      {"model": "Global Model", "score": 57.96, "setting": "10% training data"},
      {"model": "Global Model", "score": 61.88, "setting": "20% training data"},
      {"model": "Global Model", "score": 65.83, "setting": "50% training data"},
      {"model": "Local Model", "score": 66.36, "setting": "100% training data", "metrics": {"precision": 68.72, "recall": 64.16, "devPrecision": 67.24, "devRecall": 63.15, "devF1": 65.13}},
      {"model": "Swarup et al. local-global model", "score": 69.76, "setting": "100% training data", "metrics": {"precision": 70.04, "recall": 69.48, "devPrecision": 70.3, "devRecall": 68.02, "devF1": 69.14, "participant": 64.54, "amount": 78.42, "precursor": 54.16, "condition": 29.91, "target": 51.46, "type": 76.67}},
      {"model": "Swarup et al. local-global model", "score": 50.8, "setting": "5% training data"},
      {"model": "Swarup et al. local-global model", "score": 59.17, "setting": "10% training data"},
      {"model": "Swarup et al. local-global model", "score": 60.82, "setting": "20% training data"},
      {"model": "Swarup et al. local-global model", "score": 66.42, "setting": "50% training data"},
    ];
    return checked(rows, 12);
  },
};
export default board;
