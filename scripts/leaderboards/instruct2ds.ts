import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Instruct2DS v1, Sections 4 and 5.1 Table 1, S5.T1. Appendices C, D.1–D.4 and E.1 Table 6.
const rows: PaperComponents[] = [
  {
    model: 'AutoAgent (Instruct2DS system)',
    setting: 'General multi-agent comparison',
    metrics: {
      academicF1: 65.79,
      academicPrecision: 67.67,
      academicRecall: 63.84,
      stockF1: 73.54,
      stockPrecision: 94.37,
      stockRecall: 52.71,
      sportF1: 75.72,
      sportPrecision: 88.3,
      sportRecall: 63.62,
      time: 10.46,
      expense: 1.28,
    },
    link: 'https://arxiv.org/html/2505.15859#S5.T1',
  },
  {
    model: 'OpenManus (Instruct2DS system)',
    setting: 'General multi-agent comparison',
    metrics: {
      academicF1: 67.39,
      academicPrecision: 69.54,
      academicRecall: 64.4,
      stockF1: 79.75,
      stockPrecision: 97.3,
      stockRecall: 66.85,
      sportF1: 85.74,
      sportPrecision: 90.21,
      sportRecall: 80.45,
      time: 6.84,
      expense: 1.08,
    },
    link: 'https://arxiv.org/html/2505.15859#S5.T1',
  },
  {
    model: 'AutoAgents (Instruct2DS system)',
    setting: 'General multi-agent comparison',
    metrics: {
      academicF1: 63.42,
      academicPrecision: 70.8,
      academicRecall: 57.34,
      stockF1: 75.52,
      stockPrecision: 95.45,
      stockRecall: 55.81,
      sportF1: 79.83,
      sportPrecision: 87.5,
      sportRecall: 71.48,
      time: 9.12,
      expense: 1.36,
    },
    link: 'https://arxiv.org/html/2505.15859#S5.T1',
  },
];

const board: Leaderboard = {
  benchmark: 'instruct2ds',
  url: 'https://arxiv.org/abs/2505.15859',
  feed: 'https://arxiv.org/html/2505.15859',
  terms: 'Results from arXiv:2505.15859.',
  static: 'paper',
  headline:
    'We average the three domain F1 percentages equally across academic, stock and sports data collection. Each score describes a multi-agent system in the general comparison.',
  parts: {
    academicF1: { name: 'Academic · F1', unit: '%', group: 'F1', better: 'higher' },
    academicPrecision: { name: 'Academic · Precision', unit: '%', group: 'Precision', better: 'higher' },
    academicRecall: { name: 'Academic · Recall', unit: '%', group: 'Recall', better: 'higher' },
    stockF1: { name: 'Stock · F1', unit: '%', group: 'F1', better: 'higher' },
    stockPrecision: { name: 'Stock · Precision', unit: '%', group: 'Precision', better: 'higher' },
    stockRecall: { name: 'Stock · Recall', unit: '%', group: 'Recall', better: 'higher' },
    sportF1: { name: 'Sport · F1', unit: '%', group: 'F1', better: 'higher' },
    sportPrecision: { name: 'Sport · Precision', unit: '%', group: 'Precision', better: 'higher' },
    sportRecall: { name: 'Sport · Recall', unit: '%', group: 'Recall', better: 'higher' },
  },
  stats: {
    time: {
      name: 'Time before data collection',
      unit: 'minutes',
      better: 'lower',
      note: 'Excludes program execution, as defined in Appendix D.2.',
    },
    expense: {
      name: 'Expense as reported',
      unit: 'usd',
      better: 'lower',
      note: 'Table 1 gives USD without a per-task denominator.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '711e2d3b8f0c9985e9e1e6ec4dfeaf7623580e3b9fe0ee6bb0af9371af5839cd',
      completePaperScores(rows, { kind: 'mean', keys: ['academicF1', 'stockF1', 'sportF1'] }),
    );
  },
};
export default board;
