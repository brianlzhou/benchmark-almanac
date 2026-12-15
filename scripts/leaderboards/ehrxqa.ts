import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF §6.2, pp. 9–10, Table 5, AccEX|pred by QA type.
const rows: PaperComponents[] = [
  {
    model: 'ChatGPT (gpt-3.5-turbo-0613) + M³AE',
    metrics: {
      qa1lf: 1.1,
      qa1gt: 49.4,
      qa1: 17.4,
      qa2lf: 4.9,
      qa2gt: 100.0,
      qa2: 30.0,
      qa3lf: 4.8,
      qa3gt: 68.8,
      qa3: 35.7,
    },
    models: ['gpt-3.5-turbo-0613', 'M³AE'],
    setting: 'Fixed · 10-shot',
  },
  {
    model: 'ChatGPT (gpt-3.5-turbo-0613) + M³AE',
    metrics: {
      qa1lf: 87.3,
      qa1gt: 49.4,
      qa1: 48.2,
      qa2lf: 73.0,
      qa2gt: 100.0,
      qa2: 92.9,
      qa3lf: 72.5,
      qa3gt: 68.8,
      qa3: 65.9,
    },
    models: ['gpt-3.5-turbo-0613', 'M³AE'],
    setting: 'BM25 (train) · 10-shot',
  },
];

const board: Leaderboard = {
  benchmark: 'ehrxqa',
  url: 'https://arxiv.org/abs/2310.18652',
  feed: 'https://arxiv.org/pdf/2310.18652',
  terms: 'Results from arXiv:2310.18652.',
  static: 'paper',
  headline:
    'We average predicted-program execution accuracy across image, table and joint questions with equal weight per question type.',
  harnesses: 'system',
  parts: {
    qa1: { name: 'Image-related', unit: '%', better: 'higher' },
    qa2: { name: 'Table-related', unit: '%', better: 'higher' },
    qa3: { name: 'Image + table', unit: '%', better: 'higher' },
  },
  stats: {
    qa1lf: { name: 'Image-related · logical form accuracy', unit: '%', better: 'higher' },
    qa1gt: { name: 'Image-related · ground-truth execution accuracy', unit: '%', better: 'higher' },
    qa2lf: { name: 'Table-related · logical form accuracy', unit: '%', better: 'higher' },
    qa2gt: { name: 'Table-related · ground-truth execution accuracy', unit: '%', better: 'higher' },
    qa3lf: { name: 'Image + table · logical form accuracy', unit: '%', better: 'higher' },
    qa3gt: { name: 'Image + table · ground-truth execution accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '02d99416626404dc136af58326dd06c2dd5bac3b06844b92313abbf6607a9c76',
      completePaperScores(rows, { kind: 'mean', keys: ['qa1', 'qa2', 'qa3'] }),
    );
  },
};
export default board;
