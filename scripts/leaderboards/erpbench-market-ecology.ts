// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'DeepSeek-V4-Flash (snapshot unspecified)', score: 252.29, setting: 'Solo', metrics: { rank: 1.67 } },
  {
    model: 'DeepSeek-V4-Flash (snapshot unspecified)',
    score: 234.71,
    setting: 'Arena',
    metrics: { rank: 2.36, change: -17.58, ciLower: -29.79, ciUpper: -5.36 },
  },
  { model: 'Gemini 3.1 Pro Preview', score: 169.41, setting: 'Solo', metrics: { rank: 3.51 } },
  {
    model: 'Gemini 3.1 Pro Preview',
    score: 263.95,
    setting: 'Arena',
    metrics: { rank: 1.76, change: 94.54, ciLower: 78.74, ciUpper: 110.4 },
  },
  { model: 'GPT-5.5', score: 186.43, setting: 'Solo', metrics: { rank: 3.87 } },
  {
    model: 'GPT-5.5',
    score: 194.82,
    setting: 'Arena',
    metrics: { rank: 3.91, change: 8.39, ciLower: -2.84, ciUpper: 19.54 },
  },
  { model: 'Qwen 3.7 Max', score: 205.87, setting: 'Solo', metrics: { rank: 3.27 } },
  {
    model: 'Qwen 3.7 Max',
    score: 187.13,
    setting: 'Arena',
    metrics: { rank: 4.01, change: -18.74, ciLower: -29.89, ciUpper: -7.56 },
  },
  { model: 'Doubao Seed 2.0 Pro', score: 181.27, setting: 'Solo', metrics: { rank: 4.1 } },
  {
    model: 'Doubao Seed 2.0 Pro',
    score: 188.17,
    setting: 'Arena',
    metrics: { rank: 4.28, change: 6.9, ciLower: -4.9, ciUpper: 19.04 },
  },
  { model: 'Claude Opus 4.6', score: 176.78, setting: 'Solo', metrics: { rank: 4.58 } },
  {
    model: 'Claude Opus 4.6',
    score: 173.95,
    setting: 'Arena',
    metrics: { rank: 4.68, change: -2.83, ciLower: -14.6, ciUpper: 8.42 },
  },
];
const board: Leaderboard = {
  headline:
    'Each score is the mean sixth-round firm valuation in millions across the same 100 problems. Solo uses rule-based rivals. Arena matches all six models. Section 4.1 identifies the models.',
  stats: {
    change: { name: 'Arena minus Solo', unit: 'millions', better: 'higher' },
    ciLower: { name: 'Lower 95% bound on the change', unit: 'millions', better: 'higher' },
    ciUpper: { name: 'Upper 95% bound on the change', unit: 'millions', better: 'higher' },
    rank: { name: 'Mean rank', unit: 'score', better: 'lower' },
  },
  benchmark: 'erpbench-market-ecology',
  terms: 'Results from Tables 1 and 2 of arXiv:2609.04667. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2609.04667',
  feed: 'https://arxiv.org/pdf/2609.04667',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'aa95a29b61ec799b7a40d01644047a0412429ab063df418c73257a74ecc87588', rows);
  },
};
export default board;
