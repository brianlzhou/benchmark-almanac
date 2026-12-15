// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Baichuan-M1-14B', score: 6.38, metrics: { top5: 8.0, mcq: 58.31 } },
  { model: 'GPT-4o (snapshot unspecified)', score: 6.92, metrics: { top5: 12.13, mcq: 51.93 } },
  { model: 'DeepSeek-V3 (snapshot unspecified)', score: 4.13, metrics: { top5: 7.46, mcq: 50.94 } },
  { model: 'Claude 3.5 Sonnet (snapshot unspecified)', score: 17.43, metrics: { top5: 25.88, mcq: 46.81 } },
  { model: 'Qwen2.5-Max', score: 18.5, metrics: { top5: 26.5, mcq: 55.26 } },
  { model: 'QwQ-32B', score: 25.69, metrics: { top5: 38.54, mcq: 51.39 } },
  { model: 'DeepSeek-R1 (snapshot unspecified)', score: 17.79, metrics: { top5: 28.21, mcq: 58.04 } },
  { model: 'Qwen3-235B-A22B', score: 17.43, metrics: { top5: 30.54, mcq: 51.57 }, setting: 'Non-thinking' },
  { model: 'Qwen3-235B-A22B', score: 25.06, metrics: { top5: 39.62, mcq: 52.83 }, setting: 'Thinking' },
  { model: 'o1', score: 31.09, metrics: { top5: 39.44, mcq: 61.9 } },
  { model: 'o3-mini', score: 45.82, metrics: { top5: 64.51, mcq: 56.87 } },
  { model: 'Gemini 2.5 Pro (snapshot unspecified)', score: 36.38, metrics: { top5: 49.41, mcq: 67.65 } },
  { model: 'o4-mini', score: 44.2, metrics: { top5: 58.67, mcq: 63.25 } },
  { model: 'o3', score: 51.12, metrics: { top5: 68.1, mcq: 69.27 } },
];
const board: Leaderboard = {
  headline:
    'Figure 3 reports top-one diagnostic accuracy. Top-five accuracy allows up to five predictions. The multiple-choice result uses a separate version of the same cases.',
  stats: {
    top5: { name: 'Top-five accuracy', unit: '%', better: 'higher' },
    mcq: { name: 'DiagnosisArena-MCQ', unit: '%', better: 'higher' },
  },
  benchmark: 'diagnosisarena',
  terms: 'Results from Figure 3 on page 6 of arXiv:2505.14107. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2505.14107',
  feed: 'https://arxiv.org/pdf/2505.14107',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '1ced6be2967d0926f4f6b1a4fb630fcdb8b4a340f11595b9f16e241d1b41313c', rows);
  },
};
export default board;
