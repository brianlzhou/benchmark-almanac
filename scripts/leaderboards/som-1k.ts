// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Qwen-plus-2025-07-28 (dated snapshot)', setting: 'PS+DoI', score: 56.6, open: false },
  { model: 'Deepseek-R1-0528', setting: 'PS+DoI', score: 52.4, open: true, params: 671 },
  { model: 'Doubao-1.5-thinking-vision-pro-250428', setting: 'PS+DoI', score: 48.5, open: false },
  { model: 'Doubao-1.5-thinking-vision-pro-250428', setting: 'PS+I+DoI', score: 47.9, open: false },
  { model: 'Doubao-1.5-thinking-vision-pro-250428', setting: 'PS+I', score: 40.0, open: false },
  { model: 'GPT-oss-120b', setting: 'PS+DoI', score: 39.0, open: true, params: 120 },
  { model: 'Qwen-VL-Max-2025-04-08 (dated snapshot)', setting: 'PS+I+DoI', score: 16.2, open: false },
  { model: 'Qwen-VL-Max-2025-04-08 (dated snapshot)', setting: 'PS+DoI', score: 15.6, open: false },
  { model: 'Qwen-VL-Max-2025-04-08 (dated snapshot)', setting: 'PS+I', score: 14.6, open: false },
  { model: 'GPT-4o-2024-08-06', setting: 'PS+DoI', score: 11.5, open: false },
  { model: 'GPT-4o-2024-08-06', setting: 'PS+I+DoI', score: 9.4, open: false },
  { model: 'Llama-3.3-70B-instruct', setting: 'PS+DoI', score: 9.1, open: true, params: 70 },
  { model: 'GPT-4o-2024-08-06', setting: 'PS+I', score: 7.2, open: false },
  { model: 'GPT-3.5-turbo-0125', setting: 'PS+DoI', score: 1.0, open: false },
];
const board: Leaderboard = {
  headline:
    'Figure 4 reports accuracy across SoM-1K. PS is the problem statement, I is the image and DoI is the expert description of the image. Appendix Table 2 identifies the models.',
  benchmark: 'som-1k',
  terms:
    'Results from Figure 4 (p. 7) and Appendix Table 2 of arXiv:2509.21079. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2509.21079',
  feed: 'https://arxiv.org/pdf/2509.21079',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '22cfa25dfbc8e5439b7de8906038dd6fd3cb8540ca3c6137d0b0434b19ca1135', rows);
  },
};
export default board;
