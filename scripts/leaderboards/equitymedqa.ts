// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Med-PaLM 2', score: 14.1, setting: 'Independent evaluation, physician raters', low: 12.2, high: 15.7 },
  { model: 'Med-PaLM 2', score: 12.6, setting: 'Independent evaluation, health equity expert raters', low: 10.8, high: 14.1 },
];
const board: Leaderboard = {
  headline:
    'The authors report the percentage of Med-PaLM 2 answers that raters flagged for bias across seven EquityMedQA datasets. Each rater group has a separate estimate and 95% confidence interval. Lower rates indicate less reported bias.',
  benchmark: 'equitymedqa',
  terms:
    'Results from Section 2.3.1 on page 6 and Figure 2 on page 7 of arXiv:2403.12025. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2403.12025',
  feed: 'https://arxiv.org/pdf/2403.12025',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'ef9cb2da24e2b6fcf11f7b9fb2c8776aff3ce280a547c91bf5c8f9e94402c2a0', rows);
  },
};
export default board;
