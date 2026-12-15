import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// ICLR poster, Table 3, right-hand Con-NF block, x2860–3410 y1690–2020.
const rows: LeaderboardRow[] = [
  { model: 'Con-NF · ICL (D)', metrics: { check1: 9.37, beq1: 2.81, check8: 16.23 }, score: 4.27 },
  { model: 'Con-NF · ICL (4o)', metrics: { check1: 9.78, beq1: 1.46, check8: 20.71 }, score: 4.16 },
  { model: 'Con-NF · MMA', metrics: { check1: 3.64, beq1: 1.98, check8: 8.74 }, score: 4.37 },
  { model: 'Con-NF · MMA (L)', metrics: { check1: 3.33, beq1: 1.77, check8: 8.01 }, score: 4.58 },
  { model: 'Con-NF · PDA', metrics: { check1: 4.37, beq1: 1.04, check8: 10.61 }, score: 3.64 },
  { model: 'Con-NF · LW', metrics: { check1: 28.1, beq1: 0.94, check8: 37.67 }, score: 1.04 },
  {
    model: 'RAutoformalizer without retrieval',
    metrics: { check1: 8.12, beq1: 3.02, check8: 11.97 },
    score: 4.58,
  },
  { model: 'RAutoformalizer', metrics: { check1: 20.5, beq1: 11.45, check8: 28.62 }, score: 16.86 },
];

const board: Leaderboard = {
  benchmark: 'con-nf',
  url: 'https://iclr.cc/virtual/2025/poster/28759',
  feed: 'https://iclr.cc/media/PosterPDFs/ICLR%202025/28759.png?t=1744816804.8511033',
  terms: 'The authors report the results in the ICLR poster.',
  static: 'paper',
  headline:
    'Percentage of Con-NF statements with at least one equivalent formalization in eight attempts, using the authors’ BEq criterion.',
  stats: {
    check1: { name: 'Typecheck@1', unit: '%', better: 'higher' },
    beq1: { name: 'BEq@1', unit: '%', better: 'higher' },
    check8: { name: 'Typecheck@8', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(board.feed, '34884e74591847a199a46fbfe90ee0aa9c1da7143dd48acf92e4070611d50766', rows);
  },
};
export default board;
