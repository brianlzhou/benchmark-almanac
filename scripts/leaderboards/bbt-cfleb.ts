// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Chinese GPT2-base (Zhao et al.)',
    setting: 'Fine-tuned, text-to-text',
    score: 68.37,
    metrics: {
      finFE: 79.05,
      finNL: 84.09,
      finNSP: 91.3,
      finRE: 36.37,
      understanding: 72.7,
      finNA: 44.19,
      finQA: 75.22,
      generation: 59.71,
    },
  },
  {
    model: 'Chinese T5-base (Zhao et al.)',
    setting: 'Fine-tuned, text-to-text',
    score: 74.89,
    metrics: {
      finFE: 79.4,
      finNL: 87.48,
      finNSP: 95.43,
      finRE: 54.93,
      understanding: 79.56,
      finNA: 48.54,
      finQA: 83.58,
      generation: 66.06,
    },
  },
  {
    model: 'BBT-FinT5-base',
    setting: 'Fine-tuned, text-to-text',
    score: 76.29,
    metrics: {
      finFE: 80.19,
      finNL: 87.55,
      finNSP: 94.5,
      finRE: 60.62,
      understanding: 80.21,
      finNA: 50.06,
      finQA: 84.82,
      generation: 67.44,
    },
  },
  {
    model: 'BBT-FinT5-base-KE',
    setting: 'Fine-tuned, text-to-text',
    score: 76.84,
    metrics: {
      finFE: 79.43,
      finNL: 87.77,
      finNSP: 95.05,
      finRE: 61.79,
      understanding: 80.26,
      finNA: 51.36,
      finQA: 85.66,
      generation: 68.51,
    },
  },
  {
    model: 'BBT-FinT5-large',
    setting: 'Fine-tuned, text-to-text',
    score: 77.07,
    metrics: {
      finFE: 80.24,
      finNL: 88.44,
      finNSP: 94.54,
      finRE: 61.88,
      understanding: 81.78,
      finNA: 51.42,
      finQA: 85.95,
      generation: 68.69,
    },
  },
];
const board: Leaderboard = {
  headline:
    'The overall average covers six Chinese finance tasks. Four tasks measure language understanding and two measure generation. The GPT2 and T5 baselines use Chinese checkpoints trained on CLUECorpusSmall.',
  parts: {
    finFE: { name: 'FinFE accuracy', unit: '%', better: 'higher' },
    finNL: { name: 'FinNL F1', unit: 'score', better: 'higher' },
    finNSP: { name: 'FinNSP F1', unit: 'score', better: 'higher' },
    finRE: { name: 'FinRE F1', unit: 'score', better: 'higher' },
    understanding: { name: 'Understanding average', unit: 'score', better: 'higher' },
    finNA: { name: 'FinNA ROUGE', unit: 'score', better: 'higher' },
    finQA: { name: 'FinQA F1', unit: 'score', better: 'higher' },
    generation: { name: 'Generation average', unit: 'score', better: 'higher' },
  },
  benchmark: 'bbt-cfleb',
  terms: 'Results from Table 4 of arXiv:2302.09432.',
  url: 'https://arxiv.org/abs/2302.09432',
  feed: 'https://arxiv.org/pdf/2302.09432',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '832997012bf5d12a1fb7a30e501b6e87cda0d8396aa240cd2f0e86c75a0000a5', rows);
  },
};
export default board;
