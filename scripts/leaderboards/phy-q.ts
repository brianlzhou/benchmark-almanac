// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
const rows: LeaderboardRow[] = [
  { model: 'D-DDQN-Symbolic', score: 6, metrics: { local: 33.5, broad: 12.09 } },
  { model: 'D-DDQN-Image', score: 9, metrics: { local: 24.87, broad: 9.97 } },
  { model: 'Relational-Symbolic', score: 8, metrics: { local: 32.2, broad: 14.11 } },
  { model: 'Relational-Image', score: 6, metrics: { local: 23.93, broad: 8.97 } },
];
const board: Leaderboard = {
  headline:
    'Figure 5 prints the human-normalized Phy-Q scores. Equations 1 and 2 exclude the first two scenarios by design. Figure 4b reports the local and broad pass rates separately.',
  stats: {
    local: { name: 'Local generalization pass rate', unit: '%', better: 'higher' },
    broad: { name: 'Broad generalization pass rate', unit: '%', better: 'higher' },
  },
  benchmark: 'phy-q',
  terms: 'Results from PDF p. 8, equations 1–2, pp. 12–13, Figures 4b and 5 of arXiv:2108.13696.',
  url: 'https://arxiv.org/abs/2108.13696',
  feed: 'https://arxiv.org/pdf/2108.13696',
  static: 'paper',
  async fetch() {
    return chartRows(board.feed, 'd6345cee865dcff680a786696d013e248d173f6a944c4634f619c27590e20564', rows);
  },
};
export default board;
