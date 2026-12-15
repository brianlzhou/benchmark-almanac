// PubMed-PICO. Jin and Szolovits Tables 7 and 8, Hao et al. Tables 2, 4 and 8.
// The score is the mean F1 of population, intervention and outcome in sentence classification. Jin and Szolovits use ten folds. Hao et al. use the train-test split with three runs.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/W18-2308.pdf';
const digest = '0f0ed7e595e9317120d07cd72599884811d374c5ec56685fd45b342695cd7674';
const board: Leaderboard = {
  benchmark: 'pubmed-pico',
  static: 'paper',
  url: 'https://aclanthology.org/W18-2308/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the mean F1 of population, intervention and outcome in sentence classification. Jin and Szolovits use ten folds. Hao et al. use the train-test split with three runs.",
  parts: {
    "pPrecision": {"name": "Population", "unit": "%", "better": "higher", "group": "Precision"},
    "pRecall": {"name": "Population", "unit": "%", "better": "higher", "group": "Recall"},
    "pF1": {"name": "Population", "unit": "%", "better": "higher", "group": "F1"},
    "iPrecision": {"name": "Intervention", "unit": "%", "better": "higher", "group": "Precision"},
    "iRecall": {"name": "Intervention", "unit": "%", "better": "higher", "group": "Recall"},
    "iF1": {"name": "Intervention", "unit": "%", "better": "higher", "group": "F1"},
    "oPrecision": {"name": "Outcome", "unit": "%", "better": "higher", "group": "Precision"},
    "oRecall": {"name": "Outcome", "unit": "%", "better": "higher", "group": "Recall"},
    "oF1": {"name": "Outcome", "unit": "%", "better": "higher", "group": "F1"},
  },
  stats: {
    "pPrecisionSd": {"name": "Population precision standard deviation", "unit": "%"},
    "pRecallSd": {"name": "Population recall standard deviation", "unit": "%"},
    "pF1Sd": {"name": "Population F1 standard deviation", "unit": "%"},
    "iPrecisionSd": {"name": "Intervention precision standard deviation", "unit": "%"},
    "iRecallSd": {"name": "Intervention recall standard deviation", "unit": "%"},
    "iF1Sd": {"name": "Intervention F1 standard deviation", "unit": "%"},
    "oPrecisionSd": {"name": "Outcome precision standard deviation", "unit": "%"},
    "oRecallSd": {"name": "Outcome recall standard deviation", "unit": "%"},
    "oF1Sd": {"name": "Outcome F1 standard deviation", "unit": "%"},
    "training": {"name": "Training time", "unit": "hours", "better": "lower"},
    "peak": {"name": "Peak GPU memory", "unit": "gb", "better": "lower"},
    "latency": {"name": "Inference per sample", "unit": "ms", "better": "lower"},
    "gpu": {"name": "GPU-hours", "unit": "hours", "better": "lower"},
    "size": {"name": "Deployment size", "unit": "gb", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://www.ebi.ac.uk/europepmc/webservices/rest/PMC13475930/fullTextXML'))).digest('hex') !== '653bd86da6e3011e144cc4148b11a254f0bcc7423b1e9806419446957434f18b') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "N-gram logistic regression (Jin and Szolovits)", "score": 63.066667, "setting": "Ten-fold cross-validation", "metrics": {"pPrecision": 66.9, "pRecall": 68.5, "pF1": 67.7, "iPrecision": 55.6, "iRecall": 55, "iF1": 55.3, "oPrecision": 65.4, "oRecall": 67, "oF1": 66.2}, "link": "https://aclanthology.org/W18-2308.pdf#page=7"},
      {"model": "Max-pooling MLP (Jin and Szolovits)", "score": 72.166667, "setting": "Ten-fold cross-validation", "metrics": {"pPrecision": 77.8, "pRecall": 74.1, "pF1": 75.8, "iPrecision": 64.3, "iRecall": 65.9, "iF1": 64.9, "oPrecision": 73.8, "oRecall": 77.9, "oF1": 75.8}, "link": "https://aclanthology.org/W18-2308.pdf#page=7"},
      {"model": "N-gram CRF (Jin and Szolovits)", "score": 75.0, "setting": "Ten-fold cross-validation", "metrics": {"pPrecision": 82.2, "pRecall": 77.5, "pF1": 79.8, "iPrecision": 67.8, "iRecall": 70.3, "iF1": 69, "oPrecision": 76, "oRecall": 76.3, "oF1": 76.2}, "link": "https://aclanthology.org/W18-2308.pdf#page=7"},
      {"model": "Attention BiLSTM (Jin and Szolovits)", "score": 81.766667, "setting": "Ten-fold cross-validation, full model", "metrics": {"pPrecision": 87.8, "pRecall": 83.4, "pF1": 85.5, "iPrecision": 72.7, "iRecall": 81.3, "iF1": 76.7, "oPrecision": 81.1, "oRecall": 85.3, "oF1": 83.1}, "link": "https://aclanthology.org/W18-2308.pdf#page=7"},
      {"model": "Attention BiLSTM (Jin and Szolovits)", "score": 74.9, "setting": "Ten-fold cross-validation, no sequence optimization", "metrics": {"pF1": 78.2, "iF1": 68.2, "oF1": 78.3}, "link": "https://aclanthology.org/W18-2308.pdf#page=7"},
      {"model": "Llama 3.2-3B (Hao et al.)", "score": 56.033333, "setting": "Hao et al., In-context learning, temperature 0.5, 1,000 output tokens", "link": "https://www.jmir.org/2026/1/e91215/#table2", "trials": 3, "params": 3, "metrics": {"pPrecision": 51.1, "pRecall": 93.3, "pF1": 66.1, "iPrecision": 85.2, "iRecall": 14.3, "iF1": 24.5, "oPrecision": 81.9, "oRecall": 73.5, "oF1": 77.5, "pPrecisionSd": 0.7, "pRecallSd": 0.5, "pF1Sd": 0.6, "iPrecisionSd": 0.8, "iRecallSd": 0.9, "iF1Sd": 0.8, "oPrecisionSd": 0.6, "oRecallSd": 0.7, "oF1Sd": 0.6}},
      {"model": "Llama 3.2-3B (Hao et al.)", "score": 77.333333, "setting": "Hao et al., Chain of thought, temperature 0.5, 1,000 output tokens", "link": "https://www.jmir.org/2026/1/e91215/#table2", "trials": 3, "params": 3, "metrics": {"pPrecision": 74.4, "pRecall": 80.1, "pF1": 77.1, "iPrecision": 80.1, "iRecall": 62.8, "iF1": 70.4, "oPrecision": 81.5, "oRecall": 87.9, "oF1": 84.5, "pPrecisionSd": 0.5, "pRecallSd": 0.6, "pF1Sd": 0.5, "iPrecisionSd": 0.7, "iRecallSd": 0.8, "iF1Sd": 0.6, "oPrecisionSd": 0.5, "oRecallSd": 0.5, "oF1Sd": 0.4}},
      {"model": "Llama 3.2-3B (Hao et al.)", "score": 39.3, "setting": "Hao et al., Multi-path reasoning, temperature 0.5, 1,000 output tokens", "link": "https://www.jmir.org/2026/1/e91215/#table2", "trials": 3, "params": 3, "metrics": {"pPrecision": 38.1, "pRecall": 97.3, "pF1": 54.8, "iPrecision": 77, "iRecall": 12.5, "iF1": 21.5, "oPrecision": 91.8, "oRecall": 26.9, "oF1": 41.6, "pPrecisionSd": 0.9, "pRecallSd": 0.4, "pF1Sd": 0.7, "iPrecisionSd": 0.8, "iRecallSd": 1, "iF1Sd": 0.9, "oPrecisionSd": 0.6, "oRecallSd": 0.8, "oF1Sd": 0.7}},
      {"model": "Llama 3.2-3B (PubMed-PICO fine-tune)", "score": 90.733333, "setting": "Hao et al., LoRA, 2 epochs, rank 8", "link": "https://www.jmir.org/2026/1/e91215/#table4", "trials": 3, "params": 3, "metrics": {"pPrecision": 94.2, "pRecall": 89.3, "pF1": 91.7, "iPrecision": 88.2, "iRecall": 87.2, "iF1": 87.7, "oPrecision": 90.5, "oRecall": 95.2, "oF1": 92.8, "pPrecisionSd": 0.3, "pRecallSd": 0.4, "pF1Sd": 0.3, "iPrecisionSd": 0.4, "iRecallSd": 0.4, "iF1Sd": 0.3, "oPrecisionSd": 0.3, "oRecallSd": 0.2, "oF1Sd": 0.2, "training": 2.1, "peak": 16.2, "latency": 113, "gpu": 2.1, "size": 6.78}},
      {"model": "Llama 3.2-3B (PubMed-PICO fine-tune)", "score": 90.666667, "setting": "Hao et al., QLoRA, 2 epochs, rank 8, NF4", "link": "https://www.jmir.org/2026/1/e91215/#table4", "trials": 3, "params": 3, "metrics": {"pPrecision": 92.8, "pRecall": 90.5, "pF1": 91.6, "iPrecision": 90, "iRecall": 85.6, "iF1": 87.7, "oPrecision": 90.2, "oRecall": 95.1, "oF1": 92.7, "pPrecisionSd": 0.4, "pRecallSd": 0.3, "pF1Sd": 0.3, "iPrecisionSd": 0.3, "iRecallSd": 0.4, "iF1Sd": 0.3, "oPrecisionSd": 0.3, "oRecallSd": 0.2, "oF1Sd": 0.2, "training": 2.26, "peak": 12.3, "latency": 113, "gpu": 2.26, "size": 6.78}},
      {"model": "Llama 3.2-3B (PubMed-PICO fine-tune)", "score": 90.0, "setting": "Hao et al., Freeze, 2 epochs, last 2 layers", "link": "https://www.jmir.org/2026/1/e91215/#table4", "trials": 3, "params": 3, "metrics": {"pPrecision": 93.9, "pRecall": 88.9, "pF1": 91.4, "iPrecision": 88.3, "iRecall": 84.9, "iF1": 86.6, "oPrecision": 88.9, "oRecall": 95.1, "oF1": 92, "pPrecisionSd": 0.4, "pRecallSd": 0.4, "pF1Sd": 0.3, "iPrecisionSd": 0.4, "iRecallSd": 0.5, "iF1Sd": 0.4, "oPrecisionSd": 0.3, "oRecallSd": 0.3, "oF1Sd": 0.3, "training": 1.3, "peak": 19.4, "latency": 113, "gpu": 1.3, "size": 6.5}},
    ];
    return checked(rows, 11);
  },
};
export default board;
