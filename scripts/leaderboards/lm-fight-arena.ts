// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Claude 3.5 Sonnet (snapshot unspecified)', score: 100, open: false },
  { model: 'Gemini 2.5 Pro (snapshot unspecified)', score: 80, open: false },
  { model: 'Qwen2.5-VL-72B-Instruct', score: 60, open: true, params: 72 },
  { model: 'Qwen2.5-VL-32B-Instruct', score: 40, open: true, params: 32 },
  { model: 'InternVL3-78B-Instruct', score: 20, open: true, params: 78 },
  { model: 'GPT-4o (snapshot unspecified)', score: 0, open: false },
];
const board: Leaderboard = {
  headline: 'Figure 3b reports tournament win rate. Each model played one match against each of the five other models.',
  benchmark: 'lm-fight-arena',
  terms: 'Results from Figure 3b and Section 4 (p. 4) of arXiv:2510.08928. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2510.08928',
  feed: 'https://arxiv.org/pdf/2510.08928',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '5059a68da8fc37bdd3b8857b2977569e411049b6fa578ecc29dbbce1bb69b9de', rows);
  },
};
export default board;
