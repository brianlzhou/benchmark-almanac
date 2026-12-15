import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Appendix I, p. 17, Tables 1 and 2. Image fidelity is 1 − LPIPS. Mean distance is separate.
const rows: PaperComponents[] = [
  {
    model: 'DragGAN (CLIP-selected StyleGAN ensemble)',
    setting: 'Class-specific StyleGAN selection',
    metrics: {
      art: 0.71,
      landscape: 0.84,
      city: 0.74,
      countryside: 0.79,
      animals: 0.72,
      head: 0.91,
      upperBody: 0.33,
      fullBody: 0.31,
      interior: 0.57,
      objects: 0.71,
      artDistance: 59.51,
      landscapeDistance: 47.6,
      cityDistance: 41.94,
      countrysideDistance: 46.96,
      animalsDistance: 60.12,
      headDistance: 65.14,
      upperBodyDistance: 82.98,
      fullBodyDistance: 37.01,
      interiorDistance: 75.65,
      objectsDistance: 58.25,
    },
  },
  {
    model: 'DragDiffusion',
    setting: 'Stable Diffusion 1.5 · default method',
    metrics: {
      art: 0.88,
      landscape: 0.88,
      city: 0.89,
      countryside: 0.88,
      animals: 0.87,
      head: 0.85,
      upperBody: 0.89,
      fullBody: 0.95,
      interior: 0.9,
      objects: 0.87,
      artDistance: 30.74,
      landscapeDistance: 36.55,
      cityDistance: 26.18,
      countrysideDistance: 43.21,
      animalsDistance: 39.22,
      headDistance: 36.43,
      upperBodyDistance: 39.75,
      fullBodyDistance: 20.56,
      interiorDistance: 24.83,
      objectsDistance: 39.52,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'dragbench',
  url: 'https://arxiv.org/abs/2306.14435',
  feed: 'https://arxiv.org/pdf/2306.14435',
  terms: 'Results from arXiv:2306.14435.',
  static: 'paper',
  headline:
    'Mean image fidelity (1 − LPIPS) across all ten DragBench categories, weighting each category equally.',
  parts: {
    art: { name: 'Art works', unit: 'score', better: 'higher', group: 'Image fidelity' },
    landscape: { name: 'Landscape', unit: 'score', better: 'higher', group: 'Image fidelity' },
    city: { name: 'City', unit: 'score', better: 'higher', group: 'Image fidelity' },
    countryside: { name: 'Countryside', unit: 'score', better: 'higher', group: 'Image fidelity' },
    animals: { name: 'Animals', unit: 'score', better: 'higher', group: 'Image fidelity' },
    head: { name: 'Head', unit: 'score', better: 'higher', group: 'Image fidelity' },
    upperBody: { name: 'Upper body', unit: 'score', better: 'higher', group: 'Image fidelity' },
    fullBody: { name: 'Full body', unit: 'score', better: 'higher', group: 'Image fidelity' },
    interior: { name: 'Interior design', unit: 'score', better: 'higher', group: 'Image fidelity' },
    objects: { name: 'Other objects', unit: 'score', better: 'higher', group: 'Image fidelity' },
  },
  stats: {
    artDistance: {
      name: 'Art works mean distance',
      unit: 'score',
      better: 'lower',
      note: 'Euclidean distance between final and target points, in the paper’s coordinate units.',
    },
    landscapeDistance: {
      name: 'Landscape mean distance',
      unit: 'score',
      better: 'lower',
      note: 'Euclidean distance between final and target points, in the paper’s coordinate units.',
    },
    cityDistance: {
      name: 'City mean distance',
      unit: 'score',
      better: 'lower',
      note: 'Euclidean distance between final and target points, in the paper’s coordinate units.',
    },
    countrysideDistance: {
      name: 'Countryside mean distance',
      unit: 'score',
      better: 'lower',
      note: 'Euclidean distance between final and target points, in the paper’s coordinate units.',
    },
    animalsDistance: {
      name: 'Animals mean distance',
      unit: 'score',
      better: 'lower',
      note: 'Euclidean distance between final and target points, in the paper’s coordinate units.',
    },
    headDistance: {
      name: 'Head mean distance',
      unit: 'score',
      better: 'lower',
      note: 'Euclidean distance between final and target points, in the paper’s coordinate units.',
    },
    upperBodyDistance: {
      name: 'Upper body mean distance',
      unit: 'score',
      better: 'lower',
      note: 'Euclidean distance between final and target points, in the paper’s coordinate units.',
    },
    fullBodyDistance: {
      name: 'Full body mean distance',
      unit: 'score',
      better: 'lower',
      note: 'Euclidean distance between final and target points, in the paper’s coordinate units.',
    },
    interiorDistance: {
      name: 'Interior design mean distance',
      unit: 'score',
      better: 'lower',
      note: 'Euclidean distance between final and target points, in the paper’s coordinate units.',
    },
    objectsDistance: {
      name: 'Other objects mean distance',
      unit: 'score',
      better: 'lower',
      note: 'Euclidean distance between final and target points, in the paper’s coordinate units.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '5aaab2384b0ffdb785902db279183c97c9ee0d8b553a1477e2cacb721b3f0e8d',
      completePaperScores(rows, {
        kind: 'mean',
        keys: [
          'art',
          'landscape',
          'city',
          'countryside',
          'animals',
          'head',
          'upperBody',
          'fullBody',
          'interior',
          'objects',
        ],
      }),
    );
  },
};
export default board;
