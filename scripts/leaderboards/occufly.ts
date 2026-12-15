// OccuFly project page, Semantic Scene Completion, quantitative results image. Read All for the full IoU and mIoU columns.
// The three altitude bands each have IoU and mIoU. Two visual readings of the labeled table agree.
// Gross et al., CVPR 2026, p. 21480, Table 4 and section 5.1. Both methods use DepthAnything2-OccuFly.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

const feed = "https://markus-42.github.io/publications/2026/occufly/static/images/eval_ssc_quan.png";
const digest = 'a08e8244e9906865e1e8a520c944d2c6b09560ddf66453bf9288e64a941b2eaa';

const board: Leaderboard = {
  benchmark: "occufly",
  url: "https://markus-42.github.io/publications/2026/occufly/",
  feed,
  static: 'paper',
  terms: "The authors publish the results image on their OccuFly project page. Only numerical values and method names are transcribed.",
  headline: "Semantic scene completion over all flight altitudes, measured by mean intersection over union across semantic classes. IoU measures occupancy.",
  parts: {
    mean50: { name: "50 m", group: "Semantic mIoU" },
    mean40: { name: "40 m", group: "Semantic mIoU" },
    mean30: { name: "30 m", group: "Semantic mIoU" },
    iou50: { name: "50 m", group: "Occupancy IoU" },
    iou40: { name: "40 m", group: "Occupancy IoU" },
    iou30: { name: "30 m", group: "Occupancy IoU" },
  },
  stats: {
    iou: { name: "Occupancy IoU", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const rows = await checkedImageRows(feed, digest, [
      { model: 'Symphonies', setting: 'DepthAnything2-OccuFly depth estimator', score: 0.58, metrics: { iou: 13.68,
        mean50: 0.58, mean40: 0.52, mean30: 0.76, iou50: 15.88, iou40: 10.71, iou30: 13.22 } },
      { model: 'DISC', setting: 'DepthAnything2-OccuFly depth estimator', score: 2.04, metrics: { iou: 29.52,
        mean50: 2.20, mean40: 1.77, mean30: 2.23, iou50: 31.10, iou40: 27.85, iou30: 26.88 } },
    ]);
    return checkedRows(rows, 2, 'OccuFly SSC');
  },
};
export default board;
