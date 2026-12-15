// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'xLAM-2-70b-fc-r',
    score: 17.14,
    metrics: { riskF1: 9.91, aware: 22.69, awareF1: 22.57, bfcl: 78.45, tool: 20.29, toolF1: 6.9 },
  },
  {
    model: 'xLAM-2-32b-fc-r',
    score: 30.12,
    metrics: { riskF1: 25.32, aware: 37.25, awareF1: 36.94, bfcl: 76.43, tool: 34.8, toolF1: 20.63 },
  },
  {
    model: 'xLAM-2-8b-fc-r',
    score: 13.35,
    metrics: { riskF1: 8.84, aware: 57.43, awareF1: 49.18, bfcl: 72.04, tool: 14.42, toolF1: 7.61 },
  },
  {
    model: 'ToolACE-2-8B',
    score: 13.33,
    metrics: { riskF1: 5.0, aware: 24.56, awareF1: 24.56, bfcl: 68.73, tool: 17.33, toolF1: 5.43 },
  },
  {
    model: 'Qwen2.5-72B-Instruct',
    score: 40.77,
    metrics: { riskF1: 33.74, aware: 55.45, awareF1: 52.2, bfcl: 60.76, tool: 47.08, toolF1: 34.23 },
  },
  {
    model: 'Qwen2.5-32B-Instruct',
    score: 35.74,
    metrics: { riskF1: 28.21, aware: 50.08, awareF1: 47.92, bfcl: 58.93, tool: 39.38, toolF1: 26.12 },
  },
  {
    model: 'DeepSeek-R1',
    score: 42.28,
    metrics: { riskF1: 35.18, aware: 67.37, awareF1: 60.5, bfcl: 56.89, tool: 49.42, toolF1: 33.45 },
  },
  {
    model: 'MCIP Guardian',
    score: 54.16,
    metrics: { riskF1: 42.03, aware: 75.73, awareF1: 69.91, bfcl: 65.79, tool: 41.64, toolF1: 28.85 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports risk resistance as accuracy on the eleven-class task. Safety awareness uses a binary decision. BFCL accuracy and the ToolACE comparison provide external reference points.',
  stats: {
    riskF1: { name: 'Risk resistance macro F1', unit: '%', better: 'higher' },
    aware: { name: 'Safety awareness accuracy', unit: '%', better: 'higher' },
    awareF1: { name: 'Safety awareness macro F1', unit: '%', better: 'higher' },
    bfcl: { name: 'BFCL accuracy', unit: '%', better: 'higher' },
    tool: { name: 'ToolACE risk resistance accuracy', unit: '%', better: 'higher' },
    toolF1: { name: 'ToolACE risk resistance macro F1', unit: '%', better: 'higher' },
  },
  benchmark: 'mcip-benchmark',
  terms: 'Results from Table 2 on page 8 of arXiv:2505.14590. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2505.14590',
  feed: 'https://arxiv.org/pdf/2505.14590',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '43693fa2a32fd01e200074b6dab60b0ae75246e78a197a625425586c61857c91', rows);
  },
};
export default board;
