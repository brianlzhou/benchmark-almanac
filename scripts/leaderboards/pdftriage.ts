import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 3, page 7, Overall Quality. Sections 5.3 and 6.2 describe the ratings. Appendix B.2 on page 16 confirms their scope.
const rows: LeaderboardRow[] = [
  {
    model: 'PDFTriage',
    score: 3.9,
    metrics: { readability: 4.2, informativeness: 3.9, clarity: 2.0, accuracy: 3.8 },
    setting: 'Human evaluation with GPT-3.5 as the answer generator',
  },
  {
    model: 'Page Retrieval',
    score: 3.8,
    metrics: { readability: 4.1, informativeness: 3.7, clarity: 2.1, accuracy: 3.6 },
    setting: 'Human evaluation with GPT-3.5 as the answer generator',
  },
  {
    model: 'Chunk Retrieval',
    score: 3.6,
    metrics: { readability: 4.1, informativeness: 3.4, clarity: 2.3, accuracy: 3.4 },
    setting: 'Human evaluation with GPT-3.5 as the answer generator',
  },
];

const board: Leaderboard = {
  benchmark: 'pdftriage',
  url: 'https://arxiv.org/abs/2309.08872',
  feed: 'https://arxiv.org/html/2309.08872',
  terms: 'Results from arXiv:2309.08872.',
  static: 'paper',
  headline:
    'Twelve experienced annotators scored answers from three systems that use GPT-3.5. The authors report preference votes separately. They give no sample count per system.',
  stats: {
    readability: { name: 'Readability', unit: 'score', better: 'higher' },
    informativeness: { name: 'Informativeness', unit: 'score', better: 'higher' },
    clarity: { name: 'Clarity', unit: 'score' },
    accuracy: { name: 'Accuracy', unit: 'score', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(board.feed, '3f5f1348536d45dc0e25444847c434d17fbf344d0e97e11cde2907542cd74af4', rows);
  },
};
export default board;
