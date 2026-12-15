import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Appendix B, Table 3 'Ranking of ablation models, sorted by overall task-averaged human-normalized score' (HTML anchor A2.T3)
const rows: PaperComponents[] = [
  {
    model: 'MRA: LSTM + MEM + CPC',
    metrics: {
      train: 92.9,
      holdoutInterpolate: 56.2,
      holdoutExtrapolate: 52.6,
      trainSd: 3.9,
      holdoutInterpolateSd: 5.8,
      holdoutExtrapolateSd: 6.5,
    },
  },
  {
    model: 'LSTM + MEM + REC',
    metrics: {
      train: 82.2,
      holdoutInterpolate: 54.2,
      holdoutExtrapolate: 51.4,
      trainSd: 5.2,
      holdoutInterpolateSd: 2.3,
      holdoutExtrapolateSd: 4.9,
    },
  },
  {
    model: 'LSTM + MEM',
    metrics: {
      train: 78.7,
      holdoutInterpolate: 50.0,
      holdoutExtrapolate: 45.8,
      trainSd: 5.8,
      holdoutInterpolateSd: 3.1,
      holdoutExtrapolateSd: 4.5,
    },
  },
  {
    model: 'LSTM + CPC',
    metrics: {
      train: 77.6,
      holdoutInterpolate: 42.7,
      holdoutExtrapolate: 37.7,
      trainSd: 4.6,
      holdoutInterpolateSd: 2.8,
      holdoutExtrapolateSd: 5.3,
    },
  },
  {
    model: 'FF + MEM + REC',
    metrics: {
      train: 63.1,
      holdoutInterpolate: 45.4,
      holdoutExtrapolate: 45.4,
      trainSd: 9.6,
      holdoutInterpolateSd: 3.7,
      holdoutExtrapolateSd: 14.2,
    },
  },
  {
    model: 'FF + MEM + CPC',
    metrics: {
      train: 62.6,
      holdoutInterpolate: 45.4,
      holdoutExtrapolate: 41.3,
      trainSd: 5.9,
      holdoutInterpolateSd: 7.3,
      holdoutExtrapolateSd: 4.0,
    },
  },
  {
    model: 'LSTM',
    metrics: {
      train: 73.0,
      holdoutInterpolate: 40.2,
      holdoutExtrapolate: 35.6,
      trainSd: 6.9,
      holdoutInterpolateSd: 4.3,
      holdoutExtrapolateSd: 5.9,
    },
  },
  {
    model: 'FF + MEM',
    metrics: {
      train: 42.3,
      holdoutInterpolate: 27.8,
      holdoutExtrapolate: 27.0,
      trainSd: 5.8,
      holdoutInterpolateSd: 6.7,
      holdoutExtrapolateSd: 6.6,
    },
  },
  {
    model: 'FF',
    metrics: {
      train: 33.9,
      holdoutInterpolate: 23.0,
      holdoutExtrapolate: 19.7,
      trainSd: 3.3,
      holdoutInterpolateSd: 3.5,
      holdoutExtrapolateSd: 4.2,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'deepmind-memory-task-suite',
  url: 'https://arxiv.org/abs/1910.13406',
  feed: 'https://arxiv.org/html/1910.13406',
  terms: 'Results from arXiv:1910.13406.',
  static: 'paper',
  headline:
    'The Almanac averages the train, interpolation and extrapolation columns of Table 3. Each column covers 13 tasks. The authors normalize scores to human performance.',
  parts: {
    train: { name: 'Train levels', unit: '%', better: 'higher', group: 'Level set' },
    holdoutInterpolate: { name: 'Holdout-Interpolate', unit: '%', better: 'higher', group: 'Level set' },
    holdoutExtrapolate: { name: 'Holdout-Extrapolate', unit: '%', better: 'higher', group: 'Level set' },
  },
  stats: {
    trainSd: { name: 'Train standard deviation', unit: '%', better: 'lower' },
    holdoutInterpolateSd: { name: 'Holdout-Interpolate standard deviation', unit: '%', better: 'lower' },
    holdoutExtrapolateSd: { name: 'Holdout-Extrapolate standard deviation', unit: '%', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '6c9bed83162cf90fb84205469d76a1808db64f6d29e6f6ca35c704265afbb342',
      completePaperScores(rows, { kind: 'mean', keys: ['train', 'holdoutInterpolate', 'holdoutExtrapolate'] }),
    );
  },
};
export default board;
