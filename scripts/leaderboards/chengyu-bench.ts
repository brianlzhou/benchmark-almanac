import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 4, PDF p. 5. §4 Table 7, PDF p. 7 lines 1–19. Zero-based HTML row and column positions.
const rows: PaperComponents[] = [
  {
    model: 'Gemini-2.0-Flash',
    metrics: {
      connotation: 95.19,
      appropriateness: 55.07,
      cloze: 15.01,
      cloze3: 27.18,
      cloze5: 30.85,
      valid: 86.65,
    },
    open: false,
  },
  {
    model: 'Gemini-2.5-Pro',
    metrics: {
      connotation: 97.04,
      appropriateness: 73.95,
      cloze: 40.05,
      cloze3: 55.4,
      cloze5: 60.77,
      valid: 73.1,
    },
    open: false,
  },
  {
    model: 'Claude-3.7-Sonnet',
    metrics: {
      connotation: 95.19,
      appropriateness: 61.89,
      cloze: 23.78,
      cloze3: 37.37,
      cloze5: 42.3,
      valid: 67.77,
    },
    open: false,
  },
  {
    model: 'GPT-4o',
    metrics: {
      connotation: 96.11,
      appropriateness: 71.15,
      cloze: 18.19,
      cloze3: 28.16,
      cloze5: 31.95,
      valid: 69.75,
    },
    open: false,
  },
  {
    model: 'GPT-4.1',
    metrics: {
      connotation: 97.04,
      appropriateness: 66.26,
      cloze: 23.51,
      cloze3: 35.51,
      cloze5: 39.34,
      valid: 66.68,
    },
    open: false,
  },
  {
    model: 'DeepSeek-R1',
    metrics: {
      connotation: 97.56,
      appropriateness: 83.27,
      cloze: 27.12,
      cloze3: 38.05,
      cloze5: 42.23,
      valid: 80.73,
    },
    open: true,
  },
  {
    model: 'Qwen2.5-72B',
    metrics: {
      connotation: 95.74,
      appropriateness: 56.64,
      cloze: 24.99,
      cloze3: 33.37,
      cloze5: 36.77,
      valid: 71.65,
    },
    open: true,
  },
  {
    model: 'DeepSeek-V3',
    metrics: {
      connotation: 97.22,
      appropriateness: 74.83,
      cloze: 33.59,
      cloze3: 45.75,
      cloze5: 48.99,
      valid: 82.1,
    },
    open: true,
  },
];

const board: Leaderboard = {
  benchmark: 'chengyu-bench',
  url: 'https://arxiv.org/abs/2506.18105',
  feed: 'https://arxiv.org/html/2506.18105',
  terms: 'Results from arXiv:2506.18105.',
  static: 'paper',
  headline:
    'We average connotation accuracy, appropriateness accuracy and open cloze top-one accuracy equally across the three tasks.',
  parts: {
    connotation: { name: 'Evaluative Connotation', unit: '%', group: 'Task', better: 'higher' },
    appropriateness: { name: 'Appropriateness', unit: '%', group: 'Task', better: 'higher' },
    cloze: { name: 'Open Cloze · Acc.@1', unit: '%', group: 'Task', better: 'higher' },
  },
  stats: {
    cloze3: { name: 'Open Cloze · Acc.@3', unit: '%', better: 'higher' },
    cloze5: { name: 'Open Cloze · Acc.@5', unit: '%', better: 'higher' },
    valid: { name: 'Open Cloze · Valid Idiom', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '8285d396e0868b1918088334eee3cf61b7d33f14cced97cb885a1e3f6a43ce87',
      completePaperScores(rows, { kind: 'mean', keys: ['connotation', 'appropriateness', 'cloze'] }),
    );
  },
};
export default board;
