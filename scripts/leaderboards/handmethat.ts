// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [{ model: 'DRRN', score: 0.0, setting: 'Reward shaping from demonstrations, all settings' }];
const board: Leaderboard = {
  headline:
    'The authors report 0.00% overall success for DRRN with reward shaping across all settings. The other policy tables report results by difficulty level only.',
  benchmark: 'handmethat',
  terms: 'Results from Appendix C.2 (p. 30) of arXiv:2310.03779.',
  url: 'https://arxiv.org/abs/2310.03779',
  feed: 'https://arxiv.org/pdf/2310.03779',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '752e3001762ea553f795cc3facfea5fa50f4b04d1a486e9bb8b719f0374cfd65', rows);
  },
};
export default board;
