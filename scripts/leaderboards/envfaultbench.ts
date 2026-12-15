import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// NeurIPS poster, OpenHands 348-task table, x1280–2810 y1840–2620.
const rows: LeaderboardRow[] = [
  { model: 'OpenHands + GPT-5.5', metrics: {}, score: 65.8, setting: 'OpenHands · K = 10', trials: 1 },
  { model: 'OpenHands + Gemini-3.1-Pro', metrics: {}, score: 56.6, setting: 'OpenHands · K = 10', trials: 1 },
  { model: 'OpenHands + Claude-Opus-4-7', metrics: {}, score: 52.6, setting: 'OpenHands · K = 10', trials: 1 },
  { model: 'OpenHands + GLM-5.1', metrics: {}, score: 50.0, setting: 'OpenHands · K = 10', trials: 1 },
  { model: 'OpenHands + Claude-Sonnet-4-6', metrics: {}, score: 46.8, setting: 'OpenHands · K = 10', trials: 1 },
  { model: 'OpenHands + DeepSeek-V4-Flash', metrics: {}, score: 46.3, setting: 'OpenHands · K = 10', trials: 1 },
  { model: 'OpenHands + DeepSeek-V4-Pro', metrics: {}, score: 37.9, setting: 'OpenHands · K = 10', trials: 1 },
  { model: 'OpenHands + Kimi-K2.6', metrics: {}, score: 37.1, setting: 'OpenHands · K = 10', trials: 1 },
  { model: 'OpenHands + DeepSeek-V3.2', metrics: {}, score: 33.0, setting: 'OpenHands · K = 10', trials: 1 },
  { model: 'OpenHands + Qwen3-Coder-Next', metrics: {}, score: 27.6, setting: 'OpenHands · K = 10', trials: 1 },
  { model: 'DeepSeek-V3.2', metrics: {}, score: 10.9, setting: 'Zero-shot', trials: 1 },
];

const board: Leaderboard = {
  benchmark: 'envfaultbench',
  url: 'https://neurips.cc/virtual/2026/poster/139835',
  feed: 'https://neurips.cc/media/PosterPDFs/NeurIPS%202026/139835.png?t=1796407567.575408',
  terms: 'The authors report the results in the NeurIPS poster.',
  static: 'paper',
  headline:
    'Percentage of 348 environment repair tasks resolved in one run. The main setting uses OpenHands with K = 10. The zero-shot control appears separately.',
  harnesses: 'system',
  async fetch() {
    return paperChartRows(board.feed, 'd839e74be3bb81b46fa67a082b24ed7ae820127c7d88239e7295bb58d5c3b317', rows);
  },
};
export default board;
