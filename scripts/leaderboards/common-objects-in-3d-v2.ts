import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// DINOv3, arXiv:2508.10104v1, Table 13(a), camera pose estimation, CO3Dv2 column.
const rows: LeaderboardRow[] = [
  { model: 'DUSt3R', score: 76.7, metrics: {} },
  { model: 'MASt3R', score: 81.8, metrics: {} },
  { model: 'VGGSfM v2', score: 83.4, metrics: {} },
  { model: 'CUT3R', score: 82.8, metrics: {} },
  { model: 'FLARE (camera pose)', score: 83.3, metrics: {} },
  { model: 'VGGT', score: 88.2, metrics: {} },
  { model: 'VGGT with DINOv3 ViT-L', score: 89.6, metrics: {} },
];

const board: Leaderboard = {
  benchmark: 'common-objects-in-3d-v2',
  url: 'https://arxiv.org/abs/2508.10104v1',
  feed: 'https://arxiv.org/html/2508.10104v1',
  terms: 'Results from arXiv:2508.10104v1.',
  static: 'paper',
  headline:
    'The authors report area under the camera pose accuracy curve up to 30 degrees on CO3Dv2. They report the result as a percentage.',
  async fetch() {
    return paperChartRows(board.feed, '45fd9f029cb018c6853c1d52940e483b2074bd7006adb675a0523101e0dd50dd', rows);
  },
};
export default board;
