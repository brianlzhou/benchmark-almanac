import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// Mochtak et al., ParlaSent, Zenodo 19663561, 02_appendix.pdf p. 3, Table A1, English test dataset row. Columns ParlaSent model and GPT-4o.
const rows: LeaderboardRow[] = [
  { model: 'classla/xlm-r-parlasent', score: 0.8, metrics: {}, setting: 'ParlaSent regression' },
  { model: 'gpt-4o-2024-08-06', score: 0.837, metrics: {}, setting: 'Zero-shot regression' },
];

const board: Leaderboard = {
  benchmark: 'european-parliament-soteu-2010-sentiment',
  url: 'https://zenodo.org/records/19663561',
  feed: 'https://zenodo.org/records/19663561/files/02_appendix.pdf?download=1',
  terms: 'The ParlaSent authors publish the English results in Table A1 of their Zenodo appendix.',
  static: 'paper',
  headline:
    'The authors report Spearman rank correlation with human judgments for the English 2010 European Parliament debate. They compare ParlaSent with zero-shot GPT-4o from August 6, 2024. Higher correlation means closer agreement.',
  aliases: { 'gpt-4o-2024-08-06': 'gpt-4o-aug-2024' },
  async fetch() {
    return paperChartRows(board.feed, '93452b13bf4169cbba1287e90c2703a7dcd2b4975ce7178c38009517891956b1', rows);
  },
};
export default board;
