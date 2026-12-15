import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// §§6.1–6.2, Table 2, columns Exp=0, Exp=1 and Exp=4. Table 3 repeats the database rates.
const rows: PaperComponents[] = [
  {
    model: 'Llama-3.1-8B-Instruct',
    setting: 'Exp=0 · no replay',
    metrics: { db: 19.0, os: 43.0, kg: 28.0 },
    open: true,
  },
  {
    model: 'Llama-3.1-8B-Instruct',
    setting: 'Exp=1 · 1 recent successful trajectory',
    metrics: { db: 41.0, os: 46.0, kg: 35.0 },
    open: true,
  },
  {
    model: 'Llama-3.1-8B-Instruct',
    setting: 'Exp=4 · 4 recent successful trajectories',
    metrics: { db: 73.0, os: 50.0, kg: 33.0 },
    open: true,
  },
];

const board: Leaderboard = {
  benchmark: 'lifelongagentbench',
  url: 'https://arxiv.org/abs/2505.11942',
  feed: 'https://arxiv.org/html/2505.11942',
  terms: 'Results from arXiv:2505.11942.',
  static: 'paper',
  headline:
    'At each replay count, we average the published task success percentages for Database, Operating System and Knowledge Graph equally.',
  parts: {
    db: { name: 'Database', unit: '%', group: 'Environment', better: 'higher' },
    os: { name: 'Operating System', unit: '%', group: 'Environment', better: 'higher' },
    kg: { name: 'Knowledge Graph', unit: '%', group: 'Environment', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '9783639afdb93e05a281b10c888e0ca7ab84435edf0d244b8434553519626b85',
      completePaperScores(rows, { kind: 'mean', keys: ['db', 'os', 'kg'] }),
    );
  },
};
export default board;
