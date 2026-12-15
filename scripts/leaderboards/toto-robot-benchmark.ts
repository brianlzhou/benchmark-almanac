import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF p. 5, Tables II and III. §III.C–D p. 3, §V.A–B p. 4, §VI.A–B p. 5.
const rows: PaperComponents[] = [
  {
    model: 'BC + BYOL (In Domain)',
    setting: 'TOTO · train and test locations · 36 trials per task',
    trials: 36,
    metrics: { scoopingG: 4.39, scooping: 72.2, pouringG: 20.22, pouring: 66.6, seeds: 3 },
    link: 'https://arxiv.org/pdf/2306.00942#page=5',
  },
  {
    model: 'BC + MoCo (In Domain)',
    setting: 'TOTO · train and test locations · 36 trials per task',
    trials: 36,
    metrics: { scoopingG: 7.42, scooping: 83.3, pouringG: 22.86, pouring: 72.2, seeds: 3 },
    link: 'https://arxiv.org/pdf/2306.00942#page=5',
  },
  {
    model: 'BC + MoCo (Out of Domain)',
    setting: 'TOTO · train and test locations · 36 trials per task',
    trials: 36,
    metrics: { scoopingG: 2.11, scooping: 33.3, pouringG: 14.89, pouring: 55.5, seeds: 3 },
    link: 'https://arxiv.org/pdf/2306.00942#page=5',
  },
  {
    model: 'BC + ResNet50',
    setting: 'TOTO · train and test locations · 36 trials per task',
    trials: 36,
    metrics: { scoopingG: 2.83, scooping: 47.2, pouringG: 18.86, pouring: 50.0, seeds: 3 },
    link: 'https://arxiv.org/pdf/2306.00942#page=5',
  },
  {
    model: 'BC + R3M',
    setting: 'TOTO · train and test locations · 36 trials per task',
    trials: 36,
    metrics: { scoopingG: 2.97, scooping: 44.4, pouringG: 6.94, pouring: 33.3, seeds: 3 },
    link: 'https://arxiv.org/pdf/2306.00942#page=5',
  },
  {
    model: 'VINN + BYOL',
    setting: 'TOTO · train and test locations · 36 trials per task',
    trials: 36,
    metrics: { scoopingG: 7.89, scooping: 63.9, pouringG: 21.75, pouring: 47.2, seeds: 3 },
    link: 'https://arxiv.org/pdf/2306.00942#page=5',
  },
  {
    model: 'IQL + MoCo (In Domain)',
    setting: 'TOTO · train and test locations · 36 trials per task',
    trials: 36,
    metrics: { scoopingG: 6.08, scooping: 47.2, pouringG: 9.86, pouring: 38.9, seeds: 2 },
    link: 'https://arxiv.org/pdf/2306.00942#page=5',
  },
  {
    model: 'DT + MoCo (In Domain)',
    setting: 'TOTO · train and test locations · 36 trials per task',
    trials: 36,
    metrics: { scoopingG: 2.83, scooping: 27.8, pouringG: 0.0, pouring: 0.0, seeds: 1 },
    link: 'https://arxiv.org/pdf/2306.00942#page=5',
  },
];

const board: Leaderboard = {
  benchmark: 'toto-robot-benchmark',
  url: 'https://arxiv.org/abs/2306.00942',
  feed: 'https://arxiv.org/pdf/2306.00942',
  terms: 'Results from arXiv:2306.00942.',
  static: 'paper',
  headline:
    'We average scooping and pouring success percentages equally for each policy, using the paper’s combined train and test locations.',
  parts: {
    scooping: { name: 'Scooping success', unit: '%', better: 'higher' },
    pouring: { name: 'Pouring success', unit: '%', better: 'higher' },
  },
  stats: {
    scoopingG: { name: 'Mean scooping reward (grams)', unit: 'score', better: 'higher' },
    pouringG: { name: 'Mean pouring reward (grams)', unit: 'score', better: 'higher' },
    seeds: { name: 'Distinct training seeds', unit: 'count' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'c99b781a15a9c908eb6075a6c01de6492e8636256a3e8f27f50d21d4cbd57fd8',
      completePaperScores(rows, { kind: 'mean', keys: ['scooping', 'pouring'] }),
    );
  },
};
export default board;
