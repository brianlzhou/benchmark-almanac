import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Spatial Commonsense Benchmark v2. Sections 3 and 4. Tables 2a and 2b on p. 5 and Table 3 on p. 6, first three rows, Acc before the slash.
const rows: PaperComponents[] = [
  {
    model: 'BERT-large',
    setting: 'Masked word prediction, five folds',
    trials: 5,
    metrics: {
      sizeAcc: 49.8,
      sizeAccStd: 2.66,
      sizeF1: 47.7,
      sizeF1Std: 2.48,
      heightAcc: 50.8,
      heightAccStd: 2.29,
      heightF1: 50.3,
      heightF1Std: 0.25,
      positionAcc: 26.1,
      positionAccStd: 4.15,
      positionF1: 19.0,
      positionF1Std: 5.2,
    },
    link: 'https://arxiv.org/pdf/2203.08075#page=5',
  },
  {
    model: 'RoBERTa-large',
    setting: 'Masked word prediction, five folds',
    trials: 5,
    metrics: {
      sizeAcc: 54.1,
      sizeAccStd: 3.93,
      sizeF1: 52.2,
      sizeF1Std: 6.92,
      heightAcc: 50.8,
      heightAccStd: 6.43,
      heightF1: 49.2,
      heightF1Std: 7.45,
      positionAcc: 31.0,
      positionAccStd: 15.4,
      positionF1: 20.1,
      positionF1Std: 9.29,
    },
    link: 'https://arxiv.org/pdf/2203.08075#page=5',
  },
  {
    model: 'VinVL-large',
    setting: 'Masked word prediction, five folds',
    trials: 5,
    metrics: {
      sizeAcc: 61.8,
      sizeAccStd: 2.47,
      sizeF1: 54.4,
      sizeF1Std: 3.06,
      heightAcc: 64.5,
      heightAccStd: 7.61,
      heightF1: 61.5,
      heightF1Std: 10.5,
      positionAcc: 56.1,
      positionAccStd: 7.09,
      positionF1: 41.8,
      positionF1Std: 6.69,
    },
    link: 'https://arxiv.org/pdf/2203.08075#page=5',
  },
];

const board: Leaderboard = {
  benchmark: 'spatial-commonsense-benchmark',
  url: 'https://arxiv.org/abs/2203.08075',
  feed: 'https://arxiv.org/pdf/2203.08075',
  terms: 'Results from arXiv:2203.08075.',
  static: 'paper',
  headline:
    'We give equal weight to full-dataset accuracy for size, height and position under masked word prediction. Each accuracy is the published five-fold mean. The result averages tasks, without weighting by item count.',
  aliases: { 'BERT-large': 'bert-large', 'RoBERTa-large': 'roberta-large' },
  parts: {
    sizeAcc: { name: 'Object size · Accuracy', unit: '%', group: 'Full dataset', better: 'higher' },
    heightAcc: { name: 'Object height · Accuracy', unit: '%', group: 'Full dataset', better: 'higher' },
    positionAcc: {
      name: 'Positional relationship · Accuracy',
      unit: '%',
      group: 'Full dataset',
      better: 'higher',
    },
  },
  stats: {
    sizeF1: { name: 'Object size · Macro-F1', unit: '%', better: 'higher' },
    sizeAccStd: {
      name: 'Object size · Accuracy standard deviation',
      unit: '%',
      note: 'Across the five folds in percentage points.',
    },
    sizeF1Std: {
      name: 'Object size · Macro-F1 standard deviation',
      unit: '%',
      note: 'Across the five folds in percentage points.',
    },
    heightF1: { name: 'Object height · Macro-F1', unit: '%', better: 'higher' },
    heightAccStd: {
      name: 'Object height · Accuracy standard deviation',
      unit: '%',
      note: 'Across the five folds in percentage points.',
    },
    heightF1Std: {
      name: 'Object height · Macro-F1 standard deviation',
      unit: '%',
      note: 'Across the five folds in percentage points.',
    },
    positionF1: { name: 'Positional relationship · Macro-F1', unit: '%', better: 'higher' },
    positionAccStd: {
      name: 'Positional relationship · Accuracy standard deviation',
      unit: '%',
      note: 'Across the five folds in percentage points.',
    },
    positionF1Std: {
      name: 'Positional relationship · Macro-F1 standard deviation',
      unit: '%',
      note: 'Across the five folds in percentage points.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '14b2600e687b2012d2e1f62cd1f9681b00aabb75e2603ab7d1d654d656e889cd',
      completePaperScores(rows, { kind: 'mean', keys: ['sizeAcc', 'heightAcc', 'positionAcc'] }),
    );
  },
};
export default board;
