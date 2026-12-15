import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// KenSwQuAD, pages 11 and 12. The 400 test pairs are separate from the 800 training pairs.
const rows: LeaderboardRow[] = [
  { model: 'XLM-RoBERTa base (KenSwQuAD fine-tune)', score: 59.4, metrics: { exactMatch: 48 } },
];

const board: Leaderboard = {
  benchmark: 'kenswquad',
  url: 'https://arxiv.org/abs/2205.02364',
  feed: 'https://arxiv.org/pdf/2205.02364',
  terms: 'Results from arXiv:2205.02364.',
  static: 'paper',
  headline:
    'The authors report F1 on the 400 test pairs. Exact match requires the predicted answer to match the reference.',
  stats: { exactMatch: { name: 'Exact match', unit: '%', better: 'higher' } },
  async fetch() {
    return paperChartRows(board.feed, 'f4bd3de8b9ea70269fa27ce59afb21c9fff24a0c672ec92a5295ca87096ef3a5', rows);
  },
};
export default board;
