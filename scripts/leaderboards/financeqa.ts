// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 39.2,
    metrics: { tacticalBasic: 44.7, tacticalAssumption: 2.2, conceptual: 62.5 },
  },
  { model: 'o1', score: 48.7, metrics: { tacticalBasic: 42.1, tacticalAssumption: 2.2, conceptual: 85.6 } },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    score: 39.9,
    metrics: { tacticalBasic: 42.1, tacticalAssumption: 4.3, conceptual: 64.1 },
  },
  {
    model: 'Llama-3.3-70B-Instruct',
    score: 31.1,
    metrics: { tacticalBasic: 31.6, tacticalAssumption: 2.2, conceptual: 51.6 },
  },
  {
    model: 'GPT-4o (FinanceQA fine-tune)',
    score: 56.8,
    metrics: { tacticalBasic: 73.7, tacticalAssumption: 15.2, conceptual: 76.6 },
  },
];
const board: Leaderboard = {
  headline:
    'Figures 1 and 6 show total pass@1 across three kinds of finance questions. The authors scored answers by hand. The fifth run uses GPT-4o fine-tuned on the authors’ training set.',
  parts: {
    tacticalBasic: { name: 'Tactical · Basic', unit: '%', better: 'higher' },
    tacticalAssumption: { name: 'Tactical · Assumption', unit: '%', better: 'higher' },
    conceptual: { name: 'Conceptual', unit: '%', better: 'higher' },
  },
  benchmark: 'financeqa',
  terms: 'Results from Figures 1 and 6 and the comparison table on page 7 of arXiv:2501.18062.',
  url: 'https://arxiv.org/abs/2501.18062',
  feed: 'https://arxiv.org/pdf/2501.18062',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '98430e2fe7c1d59537f00698bf8a6a4061ee0394a88e6674bfe5f205576ccacf', rows);
  },
};
export default board;
