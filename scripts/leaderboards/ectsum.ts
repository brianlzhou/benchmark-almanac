// ECTSum. Tables 3 and 4.
// The score is ROUGE-1 on the held-out 20% of earnings calls, in unit fractions.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.emnlp-main.748.pdf';
const digest = 'c4aaf49a2b2a3a903a6c15ea94d2878b234dfddffd6310342b57c93be59e9731';
const board: Leaderboard = {
  benchmark: 'ectsum',
  static: 'paper',
  url: 'https://aclanthology.org/2022.emnlp-main.748/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is ROUGE-1 on the held-out 20% of earnings calls, in unit fractions.",
  stats: {
    "rouge2": {"name": "ROUGE-2", "unit": "score", "better": "higher"},
    "rougeL": {"name": "ROUGE-L", "unit": "score", "better": "higher"},
    "bert": {"name": "BERTScore", "unit": "score", "better": "higher"},
    "numPrec": {"name": "Numerical precision", "unit": "score", "better": "higher"},
    "summaC": {"name": "SummaC Conv", "unit": "score", "better": "higher"},
    "winsCorrectness": {"name": "Preferred summaries for correctness", "unit": "count", "better": "higher", "note": "The expert study compares LED with ECT-BPS on 75 calls using ten experts."},
    "pctCorrectness": {"name": "Preference rate for correctness", "unit": "%", "better": "higher", "note": "The expert study compares LED with ECT-BPS on 75 calls using ten experts."},
    "expertsCorrectness": {"name": "Experts preferring the model for correctness", "unit": "count", "better": "higher", "note": "The expert study compares LED with ECT-BPS on 75 calls using ten experts."},
    "winsRelevance": {"name": "Preferred summaries for relevance", "unit": "count", "better": "higher", "note": "The expert study compares LED with ECT-BPS on 75 calls using ten experts."},
    "pctRelevance": {"name": "Preference rate for relevance", "unit": "%", "better": "higher", "note": "The expert study compares LED with ECT-BPS on 75 calls using ten experts."},
    "expertsRelevance": {"name": "Experts preferring the model for relevance", "unit": "count", "better": "higher", "note": "The expert study compares LED with ECT-BPS on 75 calls using ten experts."},
    "winsCoverage": {"name": "Preferred summaries for coverage", "unit": "count", "better": "higher", "note": "The expert study compares LED with ECT-BPS on 75 calls using ten experts."},
    "pctCoverage": {"name": "Preference rate for coverage", "unit": "%", "better": "higher", "note": "The expert study compares LED with ECT-BPS on 75 calls using ten experts."},
    "expertsCoverage": {"name": "Experts preferring the model for coverage", "unit": "count", "better": "higher", "note": "The expert study compares LED with ECT-BPS on 75 calls using ten experts."},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "LexRank", "score": 0.122, "setting": "Unsupervised", "metrics": {"rouge2": 0.023, "rougeL": 0.154, "bert": 0.638, "numPrec": 1, "summaC": 1}},
      {"model": "DSDR", "score": 0.164, "setting": "Unsupervised", "metrics": {"rouge2": 0.042, "rougeL": 0.2, "bert": 0.662, "numPrec": 1, "summaC": 1}},
      {"model": "PacSum", "score": 0.167, "setting": "Unsupervised", "metrics": {"rouge2": 0.046, "rougeL": 0.205, "bert": 0.663, "numPrec": 1, "summaC": 1}},
      {"model": "SummaRuNNer (ECTSum fine-tune)", "score": 0.273, "setting": "Extractive", "metrics": {"rouge2": 0.107, "rougeL": 0.309, "bert": 0.647, "numPrec": 1, "summaC": 1}},
      {"model": "BertSumExt (ECTSum fine-tune)", "score": 0.307, "setting": "Extractive", "metrics": {"rouge2": 0.118, "rougeL": 0.324, "bert": 0.667, "numPrec": 1, "summaC": 1}},
      {"model": "MatchSum (ECTSum fine-tune)", "score": 0.314, "setting": "Extractive", "metrics": {"rouge2": 0.126, "rougeL": 0.335, "bert": 0.679, "numPrec": 1, "summaC": 1}},
      {"model": "BART (ECTSum fine-tune)", "score": 0.327, "setting": "Abstractive", "metrics": {"rouge2": 0.153, "rougeL": 0.361, "bert": 0.692, "numPrec": 0.594, "summaC": 0.431}},
      {"model": "Pegasus (ECTSum fine-tune)", "score": 0.334, "setting": "Abstractive", "metrics": {"rouge2": 0.185, "rougeL": 0.375, "bert": 0.708, "numPrec": 0.783, "summaC": 0.444}},
      {"model": "T5 (ECTSum fine-tune)", "score": 0.363, "setting": "Abstractive", "metrics": {"rouge2": 0.209, "rougeL": 0.413, "bert": 0.728, "numPrec": 0.796, "summaC": 0.508}},
      {"model": "BigBird (ECTSum fine-tune)", "score": 0.344, "setting": "Long document", "metrics": {"rouge2": 0.252, "rougeL": 0.4, "bert": 0.716, "numPrec": 0.844, "summaC": 0.452}},
      {"model": "LongT5 (ECTSum fine-tune)", "score": 0.438, "setting": "Long document", "metrics": {"rouge2": 0.267, "rougeL": 0.471, "bert": 0.732, "numPrec": 0.812, "summaC": 0.516}},
      {"model": "LED (ECTSum fine-tune)", "score": 0.45, "setting": "Long document", "metrics": {"rouge2": 0.271, "rougeL": 0.498, "bert": 0.737, "numPrec": 0.679, "summaC": 0.439, "winsCorrectness": 18, "pctCorrectness": 24, "expertsCorrectness": 3, "winsRelevance": 23, "pctRelevance": 31, "expertsRelevance": 3, "winsCoverage": 21, "pctCoverage": 28, "expertsCoverage": 2}},
      {"model": "ECT-BPS", "score": 0.313, "setting": "Without paraphrasing", "metrics": {"rouge2": 0.137, "rougeL": 0.351, "bert": 0.714, "numPrec": 1, "summaC": 1}},
      {"model": "ECT-BPS", "score": 0.467, "setting": "With paraphrasing", "metrics": {"rouge2": 0.307, "rougeL": 0.514, "bert": 0.764, "numPrec": 0.916, "summaC": 0.518, "winsCorrectness": 45, "pctCorrectness": 60, "expertsCorrectness": 7, "winsRelevance": 44, "pctRelevance": 59, "expertsRelevance": 7, "winsCoverage": 48, "pctCoverage": 64, "expertsCoverage": 8}},
    ];
    return checked(rows, 14);
  },
};
export default board;
