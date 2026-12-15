import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 3, p. 5, first-token top-1 columns for Python and Java. Table 5, p. 6, gives additional any-token scores.
const rows: PaperComponents[] = [
  {
    model: 'CuBERT (Python and Java checkpoints)',
    setting: 'Test partition · best attention head per relation',
    metrics: {
      pythonFirst1: 39.2,
      pythonFirst3: 58.4,
      pythonFirst10: 81.3,
      pythonFirst20: 91.4,
      javaFirst1: 39.7,
      javaFirst3: 59.8,
      javaFirst10: 80.0,
      javaFirst20: 90.2,
      pythonAny1: 64.3,
      pythonAny3: 82.7,
      pythonAny10: 96.1,
      pythonAny20: 99.2,
      javaAny1: 72.1,
      javaAny3: 87.4,
      javaAny10: 97.5,
      javaAny20: 99.5,
    },
    models: ['CuBERT (Python)', 'CuBERT (Java)'],
  },
  {
    model: 'CodeBERT',
    setting: 'Test partition · best attention head per relation',
    metrics: {
      pythonFirst1: 33.1,
      pythonFirst3: 51.8,
      pythonFirst10: 78.6,
      pythonFirst20: 89.2,
      javaFirst1: 36.3,
      javaFirst3: 57.1,
      javaFirst10: 78.3,
      javaFirst20: 88.8,
      pythonAny1: 56.0,
      pythonAny3: 76.5,
      pythonAny10: 93.5,
      pythonAny20: 97.9,
      javaAny1: 62.7,
      javaAny3: 81.1,
      javaAny10: 93.9,
      javaAny20: 97.6,
    },
    params: 0.125,
  },
  {
    model: 'RoBERTa-base',
    setting: 'Test partition · best attention head per relation',
    metrics: {
      pythonFirst1: 34.5,
      pythonFirst3: 56.9,
      pythonFirst10: 82.5,
      pythonFirst20: 91.3,
      javaFirst1: 34.7,
      javaFirst3: 57.8,
      javaFirst10: 80.3,
      javaFirst20: 90.5,
      pythonAny1: 49.4,
      pythonAny3: 74.7,
      pythonAny10: 94.4,
      pythonAny20: 98.5,
      javaAny1: 59.8,
      javaAny3: 81.4,
      javaAny10: 94.9,
      javaAny20: 98.4,
    },
    params: 0.125,
  },
];

const board: Leaderboard = {
  benchmark: 'codesyntax',
  url: 'https://arxiv.org/abs/2210.14473',
  feed: 'https://arxiv.org/pdf/2210.14473v1',
  terms: 'Results from arXiv:2210.14473v1.',
  static: 'paper',
  headline:
    'Mean of Python and Java top-1 first-token scores, weighting languages equally after averaging over relation types within each language.',
  parts: {
    pythonFirst1: { name: 'Python', unit: '%', better: 'higher', group: 'First token, top 1' },
    javaFirst1: { name: 'Java', unit: '%', better: 'higher', group: 'First token, top 1' },
  },
  stats: {
    pythonFirst3: { name: 'Python first token, top 3', unit: '%', better: 'higher' },
    pythonFirst10: { name: 'Python first token, top 10', unit: '%', better: 'higher' },
    pythonFirst20: { name: 'Python first token, top 20', unit: '%', better: 'higher' },
    javaFirst3: { name: 'Java first token, top 3', unit: '%', better: 'higher' },
    javaFirst10: { name: 'Java first token, top 10', unit: '%', better: 'higher' },
    javaFirst20: { name: 'Java first token, top 20', unit: '%', better: 'higher' },
    pythonAny1: { name: 'Python any token, top 1', unit: '%', better: 'higher' },
    pythonAny3: { name: 'Python any token, top 3', unit: '%', better: 'higher' },
    pythonAny10: { name: 'Python any token, top 10', unit: '%', better: 'higher' },
    pythonAny20: { name: 'Python any token, top 20', unit: '%', better: 'higher' },
    javaAny1: { name: 'Java any token, top 1', unit: '%', better: 'higher' },
    javaAny3: { name: 'Java any token, top 3', unit: '%', better: 'higher' },
    javaAny10: { name: 'Java any token, top 10', unit: '%', better: 'higher' },
    javaAny20: { name: 'Java any token, top 20', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'cfea2f6e427361d6df09d902e3112a819dfedfae2900b7c244cacb2136da8b24',
      completePaperScores(rows, { kind: 'mean', keys: ['pythonFirst1', 'javaFirst1'] }),
    );
  },
};
export default board;
