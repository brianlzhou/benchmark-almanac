// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Sentence-only baseline', score: 12, metrics: { dev: 13, devEvidence: 19, evidence: 19 } },
  { model: 'Table-only baseline', score: 5, metrics: { dev: 5, devEvidence: 7, evidence: 7 } },
  { model: 'Full baseline', score: 18, metrics: { dev: 19, devEvidence: 29, evidence: 29 } },
];
const board: Leaderboard = {
  headline:
    'The FEVEROUS test score counts claims with the correct verdict and at least one complete evidence set. The three baselines use different evidence sources on the same test claims.',
  stats: {
    evidence: { name: 'Test evidence coverage', unit: '%', better: 'higher' },
    dev: { name: 'Development FEVEROUS score', unit: '%', better: 'higher' },
    devEvidence: { name: 'Development evidence coverage', unit: '%', better: 'higher' },
  },
  benchmark: 'feverous',
  terms: 'Results from Table 3 (p. 9) of arXiv:2106.05707.',
  url: 'https://arxiv.org/abs/2106.05707',
  feed: 'https://arxiv.org/pdf/2106.05707',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'ccab004de543fa77dc2fe961690ec5c3bc969fb673302842f7925bbf04273fcb', rows);
  },
};
export default board;
