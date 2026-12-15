// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [{ model: 'Hatanpää/xl', score: 38.5, setting: '3-shot' }];
const board: Leaderboard = {
  headline:
    'Section 5.2 gives 38.5% mean accuracy for the largest Hatanpää model on FIN-bench. Figure 2 identifies its best setting as three-shot. This is the only exact overall value given in the text. The other model curves lack numeric labels.',
  benchmark: 'fin-bench-finnish',
  terms: 'Results from Section 5.2 and Figure 2 of arXiv:2311.05640.',
  url: 'https://arxiv.org/abs/2311.05640',
  feed: 'https://arxiv.org/pdf/2311.05640',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'ab0b979426d274bda496b4952d3485d2821ad2c981d41db936bbdd670e27e337', rows);
  },
};
export default board;
