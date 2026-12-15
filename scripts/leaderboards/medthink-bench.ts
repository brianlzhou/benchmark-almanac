// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'MedGemma-27B',
    setting: 'Zero-shot chain of thought, temperature 0, 4,096 tokens, seed 42',
    score: 0.769,
    low: 0.742,
    high: 0.798,
    params: 27,
    open: true,
    metrics: {
      expert: 0.759,
      expertLo: 0.73,
      expertHi: 0.789,
      bleurt: 0.599,
      bleurtLo: 0.589,
      bleurtHi: 0.608,
      mcq: 38.4,
      mcqLo: 34.2,
      mcqHi: 42.6,
    },
  },
  {
    model: 'HuatuoGPT-o1-70B',
    setting: 'Zero-shot chain of thought, temperature 0, 4,096 tokens, seed 42',
    score: 0.737,
    low: 0.708,
    high: 0.764,
    params: 70,
    open: true,
    metrics: { bert: 0.554, bertLo: 0.551, bertHi: 0.557, mcq: 49.0, mcqLo: 44.6, mcqHi: 53.2 },
  },
  {
    model: 'DeepSeek-R1 (snapshot unspecified)',
    setting: 'Zero-shot chain of thought, temperature 0, 4,096 tokens, seed 42',
    score: 0.727,
    low: 0.689,
    high: 0.762,
  },
  {
    model: 'Llama3-Med42-70B',
    setting: 'Zero-shot chain of thought, temperature 0, 4,096 tokens, seed 42',
    score: 0.482,
    low: 0.45,
    high: 0.514,
    params: 70,
    open: true,
    metrics: {
      expert: 0.453,
      expertLo: 0.419,
      expertHi: 0.485,
      free: 0.823,
      freeLo: 0.812,
      freeHi: 0.834,
      bert: 0.63,
      bertLo: 0.625,
      bertHi: 0.635,
    },
  },
];
const board: Leaderboard = {
  headline:
    'The reference-based judge, GPT-4o mini, measures how many expert reasoning steps each response supports. The authors average these proportions across questions. They state four exact reasoning scores with 95% confidence intervals. Prediction accuracy is a separate percentage.',
  stats: {
    expert: { name: 'Expert evaluation', unit: 'score', better: 'higher' },
    expertLo: { name: 'Expert evaluation · 95% CI lower bound', unit: 'score' },
    expertHi: { name: 'Expert evaluation · 95% CI upper bound', unit: 'score' },
    bleurt: { name: 'BLEURT', unit: 'score', better: 'higher' },
    bleurtLo: { name: 'BLEURT · 95% CI lower bound', unit: 'score' },
    bleurtHi: { name: 'BLEURT · 95% CI upper bound', unit: 'score' },
    mcq: { name: 'Prediction accuracy', unit: '%', better: 'higher' },
    mcqLo: { name: 'Prediction accuracy · 95% CI lower bound', unit: '%' },
    mcqHi: { name: 'Prediction accuracy · 95% CI upper bound', unit: '%' },
    bert: { name: 'BERTScore', unit: 'score', better: 'higher' },
    bertLo: { name: 'BERTScore · 95% CI lower bound', unit: 'score' },
    bertHi: { name: 'BERTScore · 95% CI upper bound', unit: 'score' },
    free: { name: 'Reference-free judge', unit: 'score', better: 'higher' },
    freeLo: { name: 'Reference-free judge · 95% CI lower bound', unit: 'score' },
    freeHi: { name: 'Reference-free judge · 95% CI upper bound', unit: 'score' },
  },
  benchmark: 'medthink-bench',
  terms: 'Results from Results and Discussion (pages 5–6 and 11–12), Methods (pages 14–16) of arXiv:2507.07988.',
  url: 'https://arxiv.org/abs/2507.07988',
  feed: 'https://arxiv.org/pdf/2507.07988',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'c14738c089651b40e37f206a7781442845b1b004f85d72edb1fc3ca980b7852f', rows);
  },
};
export default board;
