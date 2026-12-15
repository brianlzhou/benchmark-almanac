import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// NeurIPS poster. Two Avg. columns in the fine-grained table x2920–4122 y800–1290. Construction panel: 1,042 QA instances and best overall 72.77%.
const rows: PaperComponents[] = [
  {
    model: 'Seed-2.0-Mini',
    metrics: {
      color: 68.29,
      shape: 100.0,
      count: 77.19,
      relation: 76.09,
      static: 75.66,
      direction: 73.3,
      rotation: 35.8,
      dynamic: 69.89,
    },
  },
  {
    model: 'Gemini 2.5 Pro (snapshot unspecified)',
    metrics: {
      color: 63.41,
      shape: 87.5,
      count: 68.42,
      relation: 67.39,
      static: 67.76,
      direction: 65.39,
      rotation: 55.56,
      dynamic: 64.49,
    },
  },
  {
    model: 'Claude Sonnet 4.6',
    metrics: {
      color: 58.54,
      shape: 100.0,
      count: 45.61,
      relation: 54.35,
      static: 54.61,
      direction: 75.77,
      rotation: 58.02,
      dynamic: 74.16,
    },
  },
  {
    model: 'GPT-5.4',
    metrics: {
      color: 63.41,
      shape: 87.5,
      count: 80.7,
      relation: 95.65,
      static: 80.92,
      direction: 48.58,
      rotation: 11.11,
      dynamic: 45.17,
    },
  },
  {
    model: 'GPT-5',
    metrics: {
      color: 51.22,
      shape: 100.0,
      count: 36.84,
      relation: 82.61,
      static: 57.89,
      direction: 56.24,
      rotation: 28.4,
      dynamic: 53.71,
    },
  },
  {
    model: 'GPT-5-Mini',
    metrics: {
      color: 56.1,
      shape: 87.5,
      count: 52.63,
      relation: 82.61,
      static: 64.47,
      direction: 45.24,
      rotation: 11.11,
      dynamic: 42.13,
    },
  },
  {
    model: 'Qwen3 VL 8B Thinking',
    metrics: {
      color: 60.98,
      shape: 87.5,
      count: 70.18,
      relation: 65.22,
      static: 67.11,
      direction: 46.97,
      rotation: 60.49,
      dynamic: 48.2,
    },
  },
  {
    model: 'Qwen3.6 Plus',
    metrics: {
      color: 56.1,
      shape: 87.5,
      count: 59.65,
      relation: 54.35,
      static: 58.55,
      direction: 62.42,
      rotation: 18.52,
      dynamic: 58.43,
    },
  },
  {
    model: 'Qwen3 VL 32B Instruct',
    metrics: {
      color: 48.78,
      shape: 75.0,
      count: 59.65,
      relation: 50.0,
      static: 54.61,
      direction: 76.14,
      rotation: 60.49,
      dynamic: 74.72,
    },
  },
  {
    model: 'Qwen3 VL 8B Instruct',
    metrics: {
      color: 36.59,
      shape: 75.0,
      count: 36.84,
      relation: 45.65,
      static: 41.45,
      direction: 39.93,
      rotation: 58.02,
      dynamic: 41.57,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'webspatial',
  url: 'https://neurips.cc/virtual/2026/poster/156054',
  feed: 'https://neurips.cc/media/PosterPDFs/NeurIPS%202026/156054.png?t=1794366234.9006808',
  terms: 'The authors report the results in the NeurIPS poster.',
  static: 'paper',
  headline:
    'Mean of the published static and dynamic group accuracies. Each group has equal weight. The input percentages are rounded to two decimal places.',
  parts: {
    color: { name: 'Color', unit: '%', better: 'higher', group: 'Static' },
    shape: { name: 'Shape', unit: '%', better: 'higher', group: 'Static' },
    count: { name: 'Count', unit: '%', better: 'higher', group: 'Static' },
    relation: { name: 'Relation', unit: '%', better: 'higher', group: 'Static' },
    static: { name: 'Static average', unit: '%', better: 'higher', group: 'Static' },
    direction: { name: 'Direction', unit: '%', better: 'higher', group: 'Dynamic' },
    rotation: { name: 'Rotation', unit: '%', better: 'higher', group: 'Dynamic' },
    dynamic: { name: 'Dynamic average', unit: '%', better: 'higher', group: 'Dynamic' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '184c92755ce531b180e5a3ea40eb7bc62b3ed7eac97768ff258bd69e7e7ff884',
      completePaperScores(rows, { kind: 'mean', keys: ['static', 'dynamic'] }),
    );
  },
};
export default board;
