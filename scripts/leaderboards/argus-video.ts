// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'gemini-2.0-flash', score: 41, open: false },
  { model: 'gemini-2.0-pro-exp-02-05', score: 48, open: false },
  { model: 'gemini-1.5-flash', score: 58, open: false },
  { model: 'LLaVA-NeXT-Video-7B-DPO', score: 45, open: true, metrics: { omission: 85 } },
  { model: 'LLaVA-NeXT-Video-7B', score: 59, open: true },
  { model: 'InternVL2-4B', score: 80, open: true },
];
const board: Leaderboard = {
  headline:
    'ArgusCost-H measures hallucination cost as a percentage. The authors state six values in the text and give one exact omission cost for the same models. Lower is better.',
  stats: { omission: { name: 'Omission cost', unit: '%', better: 'lower' } },
  benchmark: 'argus-video',
  terms:
    'Results from Figures 6–7, accompanying text on pages 6–7 and Table 3 of arXiv:2506.07371. The authors list CC BY-NC-SA 4.0.',
  url: 'https://arxiv.org/abs/2506.07371',
  feed: 'https://arxiv.org/pdf/2506.07371',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '39a544b53e6f8092629162549a30b00b85c09e6e0ee51450af9241d02a87d180', rows);
  },
};
export default board;
