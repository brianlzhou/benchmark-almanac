// The source includes prose or compound cells. Verify all HTML bytes before replaying its printed values.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [{ model: 'LLaMA-3.1-70B-Instruct', score: 62.33, setting: 'Retrieval, temperature 0' }];
const board: Leaderboard = {
  headline:
    'The introduction reports overall MINTQA accuracy with retrieval. The authors do not identify the retriever for this figure.',
  benchmark: 'mintqa',
  terms: 'Results from the introduction and Appendix F of arXiv:2412.17032. The paper lists CC BY-NC-SA 4.0.',
  url: 'https://arxiv.org/abs/2412.17032',
  feed: 'https://arxiv.org/html/2412.17032',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'e070ab2ecdd82299d4680160e715559c21c2a5f8c7ba8afdff11e7396b99b3cd', rows);
  },
};
export default board;
