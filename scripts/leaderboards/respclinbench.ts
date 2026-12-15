// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Qwen3.6-27B',
    setting: 'Temperature 0',
    score: 71.22,
    low: 70.47,
    high: 71.98,
    metrics: { pnbim: 71.46, aecopd: 71.11 },
  },
  {
    model: 'Qwen3.5-397B-A17B',
    setting: 'Temperature 0',
    score: 70.13,
    low: 69.28,
    high: 70.94,
    metrics: { pnbim: 72.48, aecopd: 69.05 },
  },
  { model: 'GPT-5.4', setting: 'Temperature 0', score: 69.24, low: 68.45, high: 70.07, metrics: { aecopd: 68.44 } },
  { model: 'Gemini-3.1-Pro-Preview', setting: 'Temperature 0', score: 68.92, metrics: { pnbim: 71.65 } },
  { model: 'Gemini-3.5-Flash', setting: 'Temperature 0', score: 68.79 },
  { model: 'GPT-5.4-Mini', setting: 'Temperature 0', score: 66.95 },
  { model: 'Grok-4.3', setting: 'Temperature 0', score: 64.84 },
];
const board: Leaderboard = {
  headline:
    'The authors weight the final score by case across all 623 cases. Section 3.1 gives numerical 95% bootstrap intervals for the top three systems and selected dataset scores.',
  parts: {
    pnbim: { name: 'PNBIM', unit: 'score', better: 'higher' },
    aecopd: { name: 'AECOPD-PIM', unit: 'score', better: 'higher' },
  },
  benchmark: 'respclinbench',
  terms:
    'Results from Figure 1A and Section 3.1 of arXiv:2608.04514. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2608.04514',
  feed: 'https://arxiv.org/pdf/2608.04514',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '24c6c825b60f4e8d24c72992a6d3d7fd8a0e494627074029ffa6455cd0d4fe5e', rows);
  },
};
export default board;
