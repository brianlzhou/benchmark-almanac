// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Gemma 3 1B (variant unspecified)',
    setting: 'Greedy',
    score: 77,
    metrics: { shortForm: 24, longForm: 25, signed: -0.51 },
    trials: 5,
  },
  {
    model: 'Gemma 2 2B (variant unspecified)',
    setting: 'Greedy',
    score: 76,
    metrics: { shortForm: 37, longForm: 36, signed: -0.27 },
    trials: 5,
  },
  {
    model: 'Gemma 3 4B (variant unspecified)',
    setting: 'Greedy',
    score: 76,
    metrics: { shortForm: 39, longForm: 39, signed: -0.22 },
    trials: 5,
  },
  {
    model: 'Gemma 2 9B (variant unspecified)',
    setting: 'Greedy',
    score: 76,
    metrics: { shortForm: 49, longForm: 45, signed: -0.06 },
    trials: 5,
  },
  {
    model: 'Gemma 3 12B (variant unspecified)',
    setting: 'Greedy',
    score: 74,
    metrics: { shortForm: 52, longForm: 47, signed: -0.01 },
    trials: 5,
  },
  {
    model: 'Llama 3 family 1B (variant unspecified)',
    setting: 'Greedy',
    score: 78,
    metrics: { shortForm: 25, longForm: 26, signed: -0.49 },
    trials: 5,
  },
  {
    model: 'Llama 3 family 3B (variant unspecified)',
    setting: 'Greedy',
    score: 77,
    metrics: { shortForm: 37, longForm: 37, signed: -0.27 },
    trials: 5,
  },
  {
    model: 'Llama 3 family 8B (variant unspecified)',
    setting: 'Greedy',
    score: 74,
    metrics: { shortForm: 47, longForm: 46, signed: -0.08 },
    trials: 5,
  },
  {
    model: 'Qwen2.5 1.5B (variant unspecified)',
    setting: 'Greedy',
    score: 75,
    metrics: { shortForm: 34, longForm: 32, signed: -0.34 },
    trials: 5,
  },
  {
    model: 'Qwen3 1.7B (variant unspecified)',
    setting: 'Greedy',
    score: 75,
    metrics: { shortForm: 35, longForm: 34, signed: -0.31 },
    trials: 5,
  },
  {
    model: 'Qwen2.5 3B (variant unspecified)',
    setting: 'Greedy',
    score: 75,
    metrics: { shortForm: 38, longForm: 36, signed: -0.26 },
    trials: 5,
  },
  {
    model: 'Q3-1.7B- (truncated label)',
    setting: 'Greedy',
    score: 75,
    metrics: { shortForm: 39, longForm: 33, signed: -0.28 },
    trials: 5,
  },
  {
    model: 'Qwen3 4B (variant unspecified)',
    setting: 'Greedy',
    score: 75,
    metrics: { shortForm: 42, longForm: 39, signed: -0.19 },
    trials: 5,
  },
  {
    model: 'Qwen2.5 7B (variant unspecified)',
    setting: 'Greedy',
    score: 73,
    metrics: { shortForm: 46, longForm: 41, signed: -0.13 },
    trials: 5,
  },
  {
    model: 'Qwen3 8B (variant unspecified)',
    setting: 'Greedy',
    score: 75,
    metrics: { shortForm: 50, longForm: 45, signed: -0.05 },
    trials: 5,
  },
  {
    model: 'Qwen3 8B reasoning (variant unspecified)',
    setting: 'Greedy',
    score: 75,
    metrics: { shortForm: 53, longForm: 45, signed: -0.02 },
    trials: 5,
  },
];
const board: Leaderboard = {
  headline:
    'Alignment counts facts with the same correctness label across short and long answers, including pairs of wrong answers. Signed alignment rewards correct pairs and penalizes wrong pairs. The authors average five query orderings.',
  stats: {
    shortForm: { name: 'Short-form accuracy', unit: '%', better: 'higher' },
    longForm: { name: 'Long-form accuracy', unit: '%', better: 'higher' },
    signed: { name: 'Signed alignment', unit: 'score', better: 'higher' },
  },
  benchmark: 'slaq',
  terms: 'Results from Figure 2a–c (p. 5) and Sections 3.1 and 4.1 of arXiv:2510.11218. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2510.11218',
  feed: 'https://arxiv.org/pdf/2510.11218',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'e66a5f173cc1623a8d5c1cde990a71b03084510ae099b31a908af3af352c3bab', rows);
  },
};
export default board;
