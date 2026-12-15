// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Claude Opus 4.6', score: 0.943, metrics: { sS: 1, mS: 0.97, oQ: 0.917 } },
  { model: 'GPT-5.2', score: 0.929, metrics: { sS: 1, mS: 0.954, oQ: 0.9 } },
  { model: 'GPT-5.5', score: 0.927, metrics: { sS: 1, mS: 0.959, oQ: 0.894 } },
  { model: 'Qwen3-Max', score: 0.926, metrics: { sS: 1, mS: 0.97, oQ: 0.888 } },
  { model: 'Qwen3.5-27B', score: 0.923, metrics: { sS: 1, mS: 0.949, oQ: 0.891 } },
  { model: 'Doubao-Seed-2.0-Pro', score: 0.922, metrics: { sS: 1, mS: 0.949, oQ: 0.889 } },
  { model: 'DeepSeek-V4-Pro (snapshot unspecified)', score: 0.917, metrics: { sS: 1, mS: 0.949 } },
  { model: 'GLM-5.3', score: 0.911, metrics: { sS: 1, mS: 0.959, oQ: 0.872 } },
  { model: 'Qwen3.8-Max', score: 0.905, metrics: { sS: 1, mS: 0.975, oQ: 0.856 } },
  { model: 'Grok-4.1-Fast-Non-Reasoning', score: 0.903, metrics: { sS: 1 } },
  { model: 'DeepSeek-V3.2', score: 0.902, metrics: { sS: 1 } },
  { model: 'GLM-4.7', score: 0.895, metrics: { sS: 1, mS: 0.888 } },
  { model: 'Gemini 4 Argon', score: 0.879, metrics: { sS: 1, mS: 0.98, oQ: 0.812 } },
  { model: 'Hy3', score: 0.876, metrics: { sS: 1, mS: 0.929, oQ: 0.827 } },
  { model: 'GPT-6 (variant unspecified)', score: 0.875, metrics: { sS: 1, mS: 0.898, oQ: 0.837 } },
];
const board: Leaderboard = {
  headline:
    'Equation 6 weights each format by its number of successfully scored questions. Figure 1 reports the overall score. Format results use the numbers printed in the text, rounded for multi-select and open-ended questions.',
  parts: {
    sS: { name: 'Single-select', unit: 'score', better: 'higher' },
    mS: { name: 'Multi-select', unit: 'score', better: 'higher' },
    oQ: { name: 'Open-ended', unit: 'score', better: 'higher' },
  },
  benchmark: 'movebench',
  terms:
    'Results from Figure 1 and Section 4.2 of arXiv:2610.26185. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2610.26185',
  feed: 'https://arxiv.org/pdf/2610.26185',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'e8dffb379ba817c9cdb48c261e8220f9a4be25ffad0bb22fabc453529a24c5f9', rows);
  },
};
export default board;
