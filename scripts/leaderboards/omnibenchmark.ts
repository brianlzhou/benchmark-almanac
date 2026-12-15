// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Supcon ResNet-50', score: 35.8, setting: 'Linear probing', metrics: { inTop1: 75.1, inTop5: 92.0 } },
  { model: 'PaCo ResNet-50', score: 36.4, setting: 'Linear probing', metrics: { inTop1: 75.9, inTop5: 92.5 } },
  {
    model: 'ReCo ResNet-50',
    score: 36.9,
    setting: 'Linear probing',
    metrics: { inTop1: 76.6, inTop5: 93.0, inTop1Gain: 0.7, inTop5Gain: 0.5, omniGain: 0.5 },
  },
  { model: 'Supcon ResNet-101', score: 37.9, setting: 'Linear probing', metrics: { inTop1: 78.9, inTop5: 94.4 } },
  { model: 'PaCo ResNet-101', score: 38.4, setting: 'Linear probing', metrics: { inTop1: 79.1, inTop5: 94.4 } },
  {
    model: 'ReCo ResNet-101',
    score: 38.7,
    setting: 'Linear probing',
    metrics: { inTop1: 79.8, inTop5: 94.8, inTop1Gain: 0.7, inTop5Gain: 0.4, omniGain: 0.3 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports average top-1 accuracy on the original OmniBenchmark. The ImageNet-1k columns cover pretraining comparisons. Parentheses give improvements over PaCo with the same backbone.',
  stats: {
    inTop1: { name: 'ImageNet-1k top-1', unit: '%', better: 'higher' },
    inTop5: { name: 'ImageNet-1k top-5', unit: '%', better: 'higher' },
    inTop1Gain: {
      name: 'ImageNet-1k top-1 gain over PaCo',
      unit: 'score',
      better: 'higher',
      note: 'Percentage points on the same backbone.',
    },
    inTop5Gain: {
      name: 'ImageNet-1k top-5 gain over PaCo',
      unit: 'score',
      better: 'higher',
      note: 'Percentage points on the same backbone.',
    },
    omniGain: {
      name: 'OmniBenchmark gain over PaCo',
      unit: 'score',
      better: 'higher',
      note: 'Percentage points on the same backbone.',
    },
  },
  benchmark: 'omnibenchmark',
  terms: 'Results from Table 2 of arXiv:2207.07106.',
  url: 'https://arxiv.org/abs/2207.07106',
  feed: 'https://arxiv.org/pdf/2207.07106',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'b373227413827f6e21cf70a62b0ae24a14beea8932863e5a637463c963e09048', rows);
  },
};
export default board;
