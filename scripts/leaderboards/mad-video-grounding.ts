// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'CLIP',
    score: 1.39,
    setting: 'Zero-shot',
    metrics: {
      r1Iou01: 6.57,
      r5Iou01: 15.05,
      r10Iou01: 20.26,
      r50Iou01: 37.92,
      r100Iou01: 47.73,
      r1Iou03: 3.13,
      r5Iou03: 9.85,
      r10Iou03: 14.13,
      r50Iou03: 28.71,
      r100Iou03: 36.98,
      r5Iou05: 5.44,
      r10Iou05: 8.38,
      r50Iou05: 18.8,
      r100Iou05: 24.99,
    },
  },
  {
    model: 'VLG-Net',
    score: 1.65,
    setting: 'Trained on MAD',
    metrics: {
      r1Iou01: 3.64,
      r5Iou01: 11.66,
      r10Iou01: 17.89,
      r50Iou01: 39.78,
      r100Iou01: 51.24,
      r1Iou03: 2.76,
      r5Iou03: 9.31,
      r10Iou03: 14.65,
      r50Iou03: 34.27,
      r100Iou03: 44.87,
      r5Iou05: 5.99,
      r10Iou05: 9.77,
      r50Iou05: 24.93,
      r100Iou05: 33.95,
    },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports recall across all MAD test queries. The headline uses Recall@1 at temporal IoU 0.5, the strictest criterion the authors describe.',
  stats: {
    r1Iou01: { name: 'Recall@1 at IoU 0.1', unit: '%', better: 'higher' },
    r5Iou01: { name: 'Recall@5 at IoU 0.1', unit: '%', better: 'higher' },
    r10Iou01: { name: 'Recall@10 at IoU 0.1', unit: '%', better: 'higher' },
    r50Iou01: { name: 'Recall@50 at IoU 0.1', unit: '%', better: 'higher' },
    r100Iou01: { name: 'Recall@100 at IoU 0.1', unit: '%', better: 'higher' },
    r1Iou03: { name: 'Recall@1 at IoU 0.3', unit: '%', better: 'higher' },
    r5Iou03: { name: 'Recall@5 at IoU 0.3', unit: '%', better: 'higher' },
    r10Iou03: { name: 'Recall@10 at IoU 0.3', unit: '%', better: 'higher' },
    r50Iou03: { name: 'Recall@50 at IoU 0.3', unit: '%', better: 'higher' },
    r100Iou03: { name: 'Recall@100 at IoU 0.3', unit: '%', better: 'higher' },
    r5Iou05: { name: 'Recall@5 at IoU 0.5', unit: '%', better: 'higher' },
    r10Iou05: { name: 'Recall@10 at IoU 0.5', unit: '%', better: 'higher' },
    r50Iou05: { name: 'Recall@50 at IoU 0.5', unit: '%', better: 'higher' },
    r100Iou05: { name: 'Recall@100 at IoU 0.5', unit: '%', better: 'higher' },
  },
  benchmark: 'mad-video-grounding',
  terms: 'Results from Table 2 (p. 6) of arXiv:2112.00431.',
  url: 'https://arxiv.org/abs/2112.00431',
  feed: 'https://arxiv.org/pdf/2112.00431',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '48aa6fbea64674241c84bb1b9bf0f0e080c13fa788cb669c9bc0ddce49c9ebb4', rows);
  },
};
export default board;
