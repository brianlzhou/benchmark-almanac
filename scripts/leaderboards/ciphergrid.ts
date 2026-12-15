import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// NeurIPS poster, center-panel legend at x542–1054 y578–616, top banner and panels 02–03.
const rows: LeaderboardRow[] = [
  { model: 'GPT-5.4', metrics: { large: 25.5, baseline: 90 }, score: 41.9 },
  { model: 'GPT-5.2', metrics: { large: 0, baseline: 90 }, score: 37.5 },
  { model: 'Gemini-3.1-Pro', metrics: { large: 0, baseline: 62 }, score: 26.6 },
  { model: 'Gemini-3-Flash', metrics: { large: 0, baseline: 60 }, score: 22.5 },
  { model: 'Qwen3.5-397B', metrics: { large: 0, baseline: 40 }, score: 19.8 },
  { model: 'Qwen3.5-Plus', metrics: { large: 0, baseline: 20 }, score: 18.7 },
];

const board: Leaderboard = {
  benchmark: 'ciphergrid',
  url: 'https://neurips.cc/virtual/2026/poster/139313',
  feed: 'https://neurips.cc/media/PosterPDFs/NeurIPS%202026/139313.png?t=1794426193.8751068',
  terms: 'The authors report the results in the NeurIPS poster.',
  static: 'paper',
  headline: 'Solver-verified accuracy on all 635 encoded grid worlds, using eight demonstrations.',
  parts: {
    large: { name: 'Large grids · up to 100 × 100', unit: '%', better: 'higher' },
    baseline: { name: '5 × 5 baseline · 50 encoded worlds', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(board.feed, 'fab15c509332aafb45b253d612cee5ac61b8cde1c16061db8cc7e6652be6c7b1', rows);
  },
};
export default board;
