// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [{ model: 'Multi-task PPO', score: 8.9, setting: 'MT20', trials: 10 }];
const board: Leaderboard = {
  headline:
    'Table 4 reports the average reward across all 20 Bi-DexHands tasks for a single multitask policy, using ten seeds. Appendix D.2 describes how the authors rescale rewards across tasks.',
  benchmark: 'bi-dexhands',
  terms: 'Results from Table 4 of arXiv:2206.08686.',
  url: 'https://arxiv.org/abs/2206.08686',
  feed: 'https://arxiv.org/pdf/2206.08686',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'e5691ff204175f5cf96ef8923565e6e7d7fb82c8e4277f8165019fdd9ada4cfa', rows);
  },
};
export default board;
