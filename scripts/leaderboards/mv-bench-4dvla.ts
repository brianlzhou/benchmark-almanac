import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 2 on page 7, six In-View and six Cross-View columns per method.
const rows: PaperComponents[] = [
  {
    model: 'OpenVLA',
    setting: 'MV-Bench · 12 viewpoints',
    metrics: {
      inAvg: 52.2,
      in0: 57.4,
      in60: 50.0,
      in120: 50.6,
      in270: 43.5,
      in300: 53.8,
      in330: 57.8,
      crossAvg: 50.5,
      cross15: 64.0,
      cross45: 48.2,
      cross75: 54.2,
      cross105: 34.2,
      cross30: 63.0,
      cross90: 39.2,
    },
  },
  {
    model: '4D-VLA',
    setting: 'MV-Bench · 12 viewpoints',
    metrics: {
      inAvg: 81.0,
      in0: 83.2,
      in60: 87.0,
      in120: 79.5,
      in270: 70.2,
      in300: 75.8,
      in330: 90.2,
      crossAvg: 73.8,
      cross15: 83.4,
      cross45: 83.2,
      cross75: 74.0,
      cross105: 65.6,
      cross30: 75.8,
      cross90: 60.8,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'mv-bench-4dvla',
  url: 'https://arxiv.org/abs/2506.22242',
  feed: 'https://arxiv.org/html/2506.22242',
  terms: 'Results from arXiv:2506.22242.',
  static: 'paper',
  headline:
    'Mean success rate over the 12 camera angles, six training views and six unseen views. Each angle counts once. The two rounded paper averages are separate statistics.',
  parts: {
    in0: { name: '0°', unit: '%', better: 'higher', group: 'In-view' },
    in60: { name: '60°', unit: '%', better: 'higher', group: 'In-view' },
    in120: { name: '120°', unit: '%', better: 'higher', group: 'In-view' },
    in270: { name: '270°', unit: '%', better: 'higher', group: 'In-view' },
    in300: { name: '300°', unit: '%', better: 'higher', group: 'In-view' },
    in330: { name: '330°', unit: '%', better: 'higher', group: 'In-view' },
    cross15: { name: '15°', unit: '%', better: 'higher', group: 'Cross-view' },
    cross45: { name: '45°', unit: '%', better: 'higher', group: 'Cross-view' },
    cross75: { name: '75°', unit: '%', better: 'higher', group: 'Cross-view' },
    cross105: { name: '105°', unit: '%', better: 'higher', group: 'Cross-view' },
    cross30: { name: '30°', unit: '%', better: 'higher', group: 'Cross-view' },
    cross90: { name: '90°', unit: '%', better: 'higher', group: 'Cross-view' },
  },
  stats: {
    inAvg: { name: 'In-view · published average', unit: '%', better: 'higher' },
    crossAvg: { name: 'Cross-view · published average', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'b251b7f32f8ff722d615f77fc6c6e0074b2a973c61d80008acb132aa46c7beb9',
      completePaperScores(rows, {
        kind: 'mean',
        keys: [
          'in0',
          'in60',
          'in120',
          'in270',
          'in300',
          'in330',
          'cross15',
          'cross45',
          'cross75',
          'cross105',
          'cross30',
          'cross90',
        ],
      }),
    );
  },
};
export default board;
