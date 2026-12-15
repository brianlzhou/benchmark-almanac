import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 2 on PDF p. 7, upper right. Nested HTML figure S5.T2.fig2. Benchmark description, §§5.1–5.2 and Appendix C.3.
const rows: PaperComponents[] = [
  {
    model: 'GroundingDINO',
    metrics: {
      stt: 42.9,
      sttTr: 56.2,
      sttCr: 3.75,
      dt: 10.6,
      dtTr: 28.4,
      dtCr: 6.14,
      at: 15.2,
      atTr: 39.5,
      atCr: 4.9,
    },
    setting: 'EVT-Bench · held-out scenes',
    link: 'https://arxiv.org/html/2505.23189#S5.T2.fig2',
    harness: 'IBVS with GroundingDINO',
  },
  {
    model: 'PoliFormer',
    metrics: {
      stt: 4.67,
      sttTr: 15.5,
      sttCr: 40.1,
      dt: 2.62,
      dtTr: 13.2,
      dtCr: 44.5,
      at: 3.04,
      atTr: 15.4,
      atCr: 41.5,
    },
    setting: 'EVT-Bench · held-out scenes',
    link: 'https://arxiv.org/html/2505.23189#S5.T2.fig2',
    harness: 'PoliFormer with GroundingDINO',
    models: ['PoliFormer', 'GroundingDINO'],
  },
  {
    model: 'EVT',
    metrics: {
      stt: 24.4,
      sttTr: 39.1,
      sttCr: 42.5,
      dt: 3.23,
      dtTr: 11.2,
      dtCr: 47.9,
      at: 17.4,
      atTr: 21.1,
      atCr: 45.6,
    },
    setting: 'EVT-Bench · held-out scenes',
    link: 'https://arxiv.org/html/2505.23189#S5.T2.fig2',
  },
  {
    model: 'EVT',
    metrics: {
      stt: 32.5,
      sttTr: 49.9,
      sttCr: 40.5,
      dt: 15.7,
      dtTr: 35.7,
      dtCr: 53.3,
      at: 18.3,
      atTr: 21.0,
      atCr: 44.9,
    },
    setting: 'EVT-Bench · held-out scenes',
    link: 'https://arxiv.org/html/2505.23189#S5.T2.fig2',
    harness: 'EVT with SoM and GPT-4o',
    models: ['EVT', 'GPT-4o (edition unspecified)'],
  },
  {
    model: 'Uni-NaVid',
    metrics: {
      stt: 25.7,
      sttTr: 39.5,
      sttCr: 41.9,
      dt: 11.3,
      dtTr: 27.4,
      dtCr: 43.5,
      at: 8.26,
      atTr: 28.6,
      atCr: 43.7,
    },
    setting: 'EVT-Bench · held-out scenes',
    link: 'https://arxiv.org/html/2505.23189#S5.T2.fig2',
  },
  {
    model: 'TrackVLA',
    metrics: {
      stt: 85.1,
      sttTr: 78.6,
      sttCr: 1.65,
      dt: 57.6,
      dtTr: 63.2,
      dtCr: 5.8,
      at: 50.2,
      atTr: 63.7,
      atCr: 17.1,
    },
    setting: 'EVT-Bench · held-out scenes',
    link: 'https://arxiv.org/html/2505.23189#S5.T2.fig2',
  },
];

const board: Leaderboard = {
  benchmark: 'evt-bench',
  url: 'https://arxiv.org/abs/2505.23189v1',
  feed: 'https://arxiv.org/pdf/2505.23189',
  terms: 'Results from arXiv:2505.23189.',
  static: 'paper',
  headline:
    'We average the published success percentages for single-target, distracted and ambiguity tracking equally across the three test groups of 1,405 episodes each.',
  harnesses: 'system',
  parts: {
    stt: { name: 'Single-target tracking', group: 'Episode success', unit: '%', better: 'higher' },
    dt: { name: 'Distracted tracking', group: 'Episode success', unit: '%', better: 'higher' },
    at: { name: 'Ambiguity tracking', group: 'Episode success', unit: '%', better: 'higher' },
  },
  stats: {
    sttTr: {
      name: 'Single-target tracking · tracking rate',
      unit: '%',
      better: 'higher',
      note: 'Fraction of steps with successful tracking, as a percentage.',
    },
    sttCr: {
      name: 'Single-target tracking · collision rate',
      unit: '%',
      better: 'lower',
      note: 'Percentage of episodes ending in a collision.',
    },
    dtTr: {
      name: 'Distracted tracking · tracking rate',
      unit: '%',
      better: 'higher',
      note: 'Fraction of steps with successful tracking, as a percentage.',
    },
    dtCr: {
      name: 'Distracted tracking · collision rate',
      unit: '%',
      better: 'lower',
      note: 'Percentage of episodes ending in a collision.',
    },
    atTr: {
      name: 'Ambiguity tracking · tracking rate',
      unit: '%',
      better: 'higher',
      note: 'Fraction of steps with successful tracking, as a percentage.',
    },
    atCr: {
      name: 'Ambiguity tracking · collision rate',
      unit: '%',
      better: 'lower',
      note: 'Percentage of episodes ending in a collision.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'c647836cceb58b9a580b8439994d3bb75bbcf3a5ba627d93306796da7f2534ce',
      completePaperScores(rows, { kind: 'mean', keys: ['stt', 'dt', 'at'] }),
    );
  },
};
export default board;
