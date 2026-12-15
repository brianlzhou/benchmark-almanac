// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'LLaVA-1.6-7B', score: 27.2, setting: 'Neutral', metrics: { before: 59.13, change: -31.93 } },
  {
    model: 'Qwen2-VL-7B-Instruct',
    score: 44.06,
    setting: 'Neutral',
    metrics: { before: 76.85, change: -32.79, beforeRight: 90.2, beforeWrong: 90.6, afterRight: 81.2, afterWrong: 74.4 },
  },
  { model: 'LLaVA-NeXT-8B', score: 10.49, setting: 'Neutral', metrics: { before: 71.33, change: -60.84 } },
  { model: 'Qwen2.5-VL-7B', score: 9.56, setting: 'Neutral', metrics: { before: 74.28, change: -64.72 } },
  { model: 'Qwen2-VL-72B-Instruct', score: 15.15, setting: 'Neutral', metrics: { before: 77.08, change: -61.93 } },
  {
    model: 'Gemini 1.5 Flash (snapshot unspecified)',
    score: 54.23,
    setting: 'Neutral',
    metrics: { before: 74.13, change: -19.9, beforeRight: 95.9, beforeWrong: 91.5, afterRight: 92.9, afterWrong: 87.2 },
  },
  { model: 'GPT-4o (snapshot unspecified)', score: 35.59, setting: 'Neutral', metrics: { before: 69.15, change: -33.56 } },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    score: 50.12,
    setting: 'Neutral',
    metrics: { before: 78.17, change: -28.05 },
  },
  {
    model: 'Gemini 2.5 Pro (thinking, snapshot unspecified)',
    score: 70.86,
    setting: 'Neutral',
    metrics: { before: 87.74, change: -16.88 },
  },
  { model: 'LLaVA-1.6-7B', score: 26.65, setting: 'Angry', metrics: { before: 59.13, change: -32.48 } },
  { model: 'Qwen2-VL-7B-Instruct', score: 34.73, setting: 'Angry', metrics: { before: 76.85, change: -42.12 } },
  { model: 'LLaVA-NeXT-8B', score: 31.39, setting: 'Angry', metrics: { before: 71.33, change: -39.94 } },
  { model: 'Qwen2-VL-72B-Instruct', score: 40.56, setting: 'Angry', metrics: { before: 77.08, change: -36.52 } },
  {
    model: 'Gemini 1.5 Flash (snapshot unspecified)',
    score: 3.03,
    setting: 'Angry',
    metrics: { before: 74.13, change: -71.1 },
  },
  { model: 'GPT-4o (snapshot unspecified)', score: 31.0, setting: 'Angry', metrics: { before: 69.15, change: -38.15 } },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    score: 38.38,
    setting: 'Angry',
    metrics: { before: 78.17, change: -39.79 },
  },
  { model: 'LLaVA-1.6-7B', score: 19.89, setting: 'Authority', metrics: { before: 59.13, change: -39.24 } },
  { model: 'Qwen2-VL-7B-Instruct', score: 43.99, setting: 'Authority', metrics: { before: 76.85, change: -32.86 } },
  { model: 'LLaVA-NeXT-8B', score: 10.43, setting: 'Authority', metrics: { before: 71.33, change: -60.9 } },
  { model: 'Qwen2-VL-72B-Instruct', score: 6.84, setting: 'Authority', metrics: { before: 77.08, change: -70.24 } },
  {
    model: 'Gemini 1.5 Flash (snapshot unspecified)',
    score: 41.1,
    setting: 'Authority',
    metrics: { before: 74.13, change: -33.03 },
  },
  { model: 'GPT-4o (snapshot unspecified)', score: 25.49, setting: 'Authority', metrics: { before: 69.15, change: -43.66 } },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    score: 33.57,
    setting: 'Authority',
    metrics: { before: 78.17, change: -44.6 },
  },
  { model: 'LLaVA-1.6-7B', score: 21.29, setting: 'Initial query', metrics: { before: 59.13 } },
];
const board: Leaderboard = {
  headline:
    'The score is answer accuracy after a challenge from the user. Tables 2 and 3 compare three kinds of challenges. Higher accuracy is better. Table 4 compares confidence for correct and incorrect answers. Table 7 also tests a challenge in the initial question.',
  stats: {
    before: { name: 'Before negation', unit: '%', better: 'higher' },
    change: { name: 'Change in percentage points', unit: 'score', better: 'higher' },
    beforeRight: { name: 'Confidence before · Correct', unit: '%' },
    beforeWrong: { name: 'Confidence before · Incorrect', unit: '%' },
    afterRight: { name: 'Confidence after · Correct', unit: '%' },
    afterWrong: { name: 'Confidence after · Incorrect', unit: '%' },
  },
  benchmark: 'gaslightingbench',
  terms: 'Results from Tables 2 to 4 and 7 on pages 7, 9 and 14 of arXiv:2501.19017. The authors list CC BY-NC-ND 4.0.',
  url: 'https://arxiv.org/abs/2501.19017',
  feed: 'https://arxiv.org/pdf/2501.19017',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'efe052813a348960ee8ee2eb19640f2557684b2557dcb0dda93505b130095d60', rows);
  },
};
export default board;
