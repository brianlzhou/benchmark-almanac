// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Keye-VL-8B', params: 8, score: 68.03 },
  { model: 'MiMo-VL-7B-RL', params: 7, score: 57.62 },
];
const board: Leaderboard = {
  headline:
    'Section 6.2 reports average KC-MMBench accuracy for the two leading models. Tables 5 and 6 cover a different internal benchmark.',
  benchmark: 'kc-mmbench',
  terms:
    'Results from Section 6.2 on page 16 of arXiv:2507.01949. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2507.01949',
  feed: 'https://arxiv.org/pdf/2507.01949',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '136791e334f2125d84f12b95fa1bcb8024f81971025000befec32ae77b70a8b3', rows);
  },
};
export default board;
