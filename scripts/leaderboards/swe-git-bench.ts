import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// NeurIPS poster, Exact reproduction is hard chart, x1550–2924 y1700–2400. April 2026 snapshot.
const rows: LeaderboardRow[] = [
  { model: 'Gemini-3-Pro', metrics: {}, score: 26.5 },
  { model: 'Kimi-K2.5', metrics: {}, score: 25.7 },
  { model: 'GPT-5.4', metrics: {}, score: 25.3 },
  { model: 'Qwen3.5-397B-A17B', metrics: {}, score: 22.4 },
  { model: 'GLM-5', metrics: {}, score: 21.4 },
];

const board: Leaderboard = {
  benchmark: 'swe-git-bench',
  url: 'https://neurips.cc/virtual/2026/poster/139812',
  feed: 'https://neurips.cc/media/PosterPDFs/NeurIPS%202026/139812.png?t=1792426170.289341',
  terms: 'The authors report the results in the NeurIPS poster.',
  static: 'paper',
  headline:
    'Whole-file exact match on SWE-Git-Bench, April 2026. The poster shows five of the 36 evaluated endpoints.',
  async fetch() {
    return paperChartRows(board.feed, '1d47f8aa2bcd62e76a53fd46f6c702ced342ff554af046d09e34ad74ba16baf9', rows);
  },
};
export default board;
