// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'TAPEX-Zero-large', setting: 'Zero-shot', score: 29.72, params: 0.78, metrics: { binary: 48.28 } },
  { model: 'TAPEX-Zero-large', setting: 'Three-shot', score: 23.47, params: 0.78, metrics: { binary: 42.44 } },
  { model: 'TAPEX-Zero-XL', setting: 'Zero-shot', score: 34.3, params: 3, metrics: { binary: 49.77 } },
  { model: 'TAPEX-Zero-XL', setting: 'Three-shot', score: 25.62, params: 3, metrics: { binary: 42.12 } },
  { model: 'Flan-T5-base', setting: 'Zero-shot', score: 26.56, params: 0.25, metrics: { binary: 47.38 } },
  { model: 'Flan-T5-base', setting: 'Three-shot', score: 24.09, params: 0.25, metrics: { binary: 44.82 } },
  { model: 'Flan-T5-large', setting: 'Zero-shot', score: 32.55, params: 0.78, metrics: { binary: 51.58 } },
  { model: 'Flan-T5-large', setting: 'Three-shot', score: 27.3, params: 0.78, metrics: { binary: 49.62 } },
  { model: 'FLan-T5-XL', setting: 'Zero-shot', score: 38.05, params: 3, metrics: { binary: 52.41 } },
  { model: 'FLan-T5-XL', setting: 'Three-shot', score: 29.21, params: 3, metrics: { binary: 48.05 } },
  { model: 'Flan-T5-XXL', setting: 'Zero-shot', score: 34.91, params: 11, metrics: { binary: 59.6 } },
  { model: 'Flan-T5-XXL', setting: 'Three-shot', score: 34.04, params: 11, metrics: { binary: 60.48 } },
  { model: 'Alpaca-7B', setting: 'Zero-shot', open: true, score: 27.59, params: 7, metrics: { binary: 37.22 } },
  { model: 'Alpaca-7B', setting: 'Three-shot', open: true, score: 28.95, params: 7, metrics: { binary: 40.46 } },
  { model: 'Vicuna-7B', setting: 'Zero-shot', open: true, score: 32.47, params: 7, metrics: { binary: 63.62 } },
  { model: 'Vicuna-7B', setting: 'Three-shot', open: true, score: 34.26, params: 7, metrics: { binary: 50.35 } },
  { model: 'Vicuna-13B', setting: 'Zero-shot', open: true, score: 29.63, params: 13, metrics: { binary: 41.82 } },
  { model: 'Vicuna-13B', setting: 'Three-shot', open: true, score: 35.16, params: 13, metrics: { binary: 55.11 } },
  { model: 'LLaMA-7B', setting: 'Zero-shot', open: true, score: 32.26, params: 7, metrics: { binary: 49.05 } },
  { model: 'LLaMA-7B', setting: 'Three-shot', open: true, score: 27.17, params: 7, metrics: { binary: 45.24 } },
  { model: 'LLaMA-13B', setting: 'Zero-shot', open: true, score: 37.18, params: 13, metrics: { binary: 53.97 } },
  { model: 'LLaMA-13B', setting: 'Three-shot', open: true, score: 32.66, params: 13, metrics: { binary: 44.39 } },
  { model: 'text-davinci-003', setting: 'Zero-shot', open: false, score: 41.41, params: 175, metrics: { binary: 68.44 } },
  { model: 'text-davinci-003', setting: 'Three-shot', open: false, score: 41.58, params: 175, metrics: { binary: 68.1 } },
  {
    model: 'text-davinci-003',
    setting: 'Three-shot, chain of thought',
    open: false,
    score: 42.6,
    params: 175,
    metrics: { binary: 68.46 },
  },
  { model: 'GPT-4 (snapshot unspecified)', setting: 'Zero-shot', open: false, score: 64.8, metrics: { binary: 78.22 } },
  { model: 'GPT-4 (snapshot unspecified)', setting: 'Three-shot', open: false, score: 63.21, metrics: { binary: 77.98 } },
  {
    model: 'GPT-4 (snapshot unspecified)',
    setting: 'Three-shot, chain of thought',
    open: false,
    score: 62.77,
    metrics: { binary: 76.85 },
  },
];
const board: Leaderboard = {
  headline:
    'Three-class macro-F1 on the full unseen test set. The two-class evaluation omits claims with insufficient information. In-context evaluation uses three held-out examples.',
  parts: { binary: { name: 'Two-class macro-F1', unit: '%', better: 'higher' } },
  aliases: { 'text-davinci-003': 'davinci-003' },
  benchmark: 'scitab',
  terms: 'Results from Table 4 of arXiv:2305.13186.',
  url: 'https://arxiv.org/abs/2305.13186',
  feed: 'https://arxiv.org/pdf/2305.13186',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '84d0c4afccf1b776b7a3c752c9f4b18580d199ccdbadc67a27f1fc02e9ea77ac', rows);
  },
};
export default board;
