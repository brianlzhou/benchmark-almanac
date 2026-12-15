import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// HTML §3, §4.1 and Tables 6–7 (S4.T6, S4.T7). Table 5 (S2.T5) and Appendix C Table 10 (A3.T10).
const rows: PaperComponents[] = [
  {
    model: 'ALBERT-XXL-v2',
    metrics: { googleSentiment: 88.0, redditSentiment: 75.0, redditSarcasm: 65.0, trainable: 0.223 },
    setting: 'Full-precision fine-tuning within each variety, 30 epochs, batch size 8',
  },
  {
    model: 'BERT-Large',
    metrics: { googleSentiment: 88.0, redditSentiment: 80.0, redditSarcasm: 60.0, trainable: 0.34 },
    setting: 'Full-precision fine-tuning within each variety, 30 epochs, batch size 8',
  },
  {
    model: 'RoBERTa-Large',
    metrics: { googleSentiment: 89.0, redditSentiment: 79.0, redditSarcasm: 55.0, trainable: 0.355 },
    setting: 'Full-precision fine-tuning within each variety, 30 epochs, batch size 8',
  },
  {
    model: 'Multilingual-BERT-Base',
    metrics: { googleSentiment: 88.0, redditSentiment: 65.0, redditSarcasm: 68.0, trainable: 0.177 },
    setting: 'Full-precision fine-tuning within each variety, 30 epochs, batch size 8',
  },
  {
    model: 'Multilingual-DistilBERT-Base',
    metrics: { googleSentiment: 86.0, redditSentiment: 78.0, redditSarcasm: 51.0, trainable: 0.134 },
    setting: 'Full-precision fine-tuning within each variety, 30 epochs, batch size 8',
  },
  {
    model: 'XLM-RoBERTa-Large',
    metrics: { googleSentiment: 77.0, redditSentiment: 73.0, redditSarcasm: 62.0, trainable: 0.355 },
    setting: 'Full-precision fine-tuning within each variety, 30 epochs, batch size 8',
  },
  {
    model: 'Gemma2-27B-Instruct',
    metrics: { googleSentiment: 79.0, redditSentiment: 60.0, redditSarcasm: 45.0, trainable: 27.0 },
    setting: 'QLoRA fine-tuning within each variety, 30 epochs, batch size 8',
  },
  {
    model: 'Mistral-Small-Instruct-2409',
    metrics: { googleSentiment: 91.0, redditSentiment: 84.0, redditSarcasm: 68.0, trainable: 22.0 },
    setting: 'QLoRA fine-tuning within each variety, 30 epochs, batch size 8',
  },
  {
    model: 'Qwen2.5-72B-Instruct',
    metrics: { googleSentiment: 45.0, redditSentiment: 82.0, redditSarcasm: 52.0, trainable: 72.0 },
    setting: 'QLoRA fine-tuning within each variety, 30 epochs, batch size 8',
  },
];

const board: Leaderboard = {
  benchmark: 'besstie',
  url: 'https://arxiv.org/abs/2412.04726',
  feed: 'https://arxiv.org/html/2412.04726',
  terms: 'Results from arXiv:2412.04726.',
  static: 'paper',
  headline:
    'We average macro F-scores equally across Google sentiment, Reddit sentiment and Reddit sarcasm, as percentages. Each score already averages Australian, Indian and British English.',
  aliases: { 'Multilingual-BERT-Base': 'mbert' },
  parts: {
    googleSentiment: { name: 'Google · sentiment', unit: '%', better: 'higher', group: 'Domain and task' },
    redditSentiment: { name: 'Reddit · sentiment', unit: '%', better: 'higher', group: 'Domain and task' },
    redditSarcasm: { name: 'Reddit · sarcasm', unit: '%', better: 'higher', group: 'Domain and task' },
  },
  stats: {
    trainable: {
      name: 'Trainable parameters',
      unit: 'billions',
      note: 'The size column from Appendix C, converted to billions.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'e9af0ca1c9422cb10eff08b6c9da2887f81b782a82bd5aab6a8e7ebe276e4560',
      completePaperScores(rows, { kind: 'mean', keys: ['googleSentiment', 'redditSentiment', 'redditSarcasm'] }),
    );
  },
};
export default board;
