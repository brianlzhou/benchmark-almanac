import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// Karpathy et al., CVPR 2014, Table 1, PDF p. 5, Video Hit@1.
const rows: LeaderboardRow[] = [
  { model: 'Feature Histograms + Neural Net', score: 55.3, metrics: {} },
  { model: 'Single-Frame', score: 59.3, metrics: { clip1: 41.1, video5: 77.7 } },
  { model: 'Single-Frame + Multires', score: 60.0, metrics: { clip1: 42.4, video5: 78.5 } },
  { model: 'Single-Frame Fovea Only', score: 49.9, metrics: { clip1: 30, video5: 72.8 } },
  { model: 'Single-Frame Context Only', score: 56, metrics: { clip1: 38.1, video5: 77.2 } },
  { model: 'Early Fusion', score: 57.7, metrics: { clip1: 38.9, video5: 76.8 } },
  { model: 'Late Fusion', score: 59.3, metrics: { clip1: 40.7, video5: 78.7 } },
  { model: 'Slow Fusion', score: 60.9, metrics: { clip1: 41.9, video5: 80.2 } },
  {
    model: 'CNN Average (Single+Early+Late+Slow)',
    score: 63.9,
    metrics: { clip1: 41.4, video5: 82.4 },
    models: ['Single-Frame', 'Early Fusion', 'Late Fusion', 'Slow Fusion'],
  },
];

const board: Leaderboard = {
  benchmark: 'sports-1m',
  url: 'https://cs.stanford.edu/people/karpathy/deepvideo/deepvideo_cvpr2014.pdf',
  feed: 'https://cs.stanford.edu/people/karpathy/deepvideo/deepvideo_cvpr2014.pdf',
  terms: 'The result source is Karpathy et al., CVPR 2014, Table 1, page 5, Video Hit@1.',
  static: 'paper',
  headline: 'Video Hit@1 is the percentage of 200,000 Sports-1M test videos with a correct label ranked first.',
  stats: {
    clip1: { name: 'Clip Hit@1', unit: '%', better: 'higher' },
    video5: { name: 'Video Hit@5', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(board.feed, 'b3da4b090f0eb705b28666d1c7b36e4ecce543debe8887a939ccd39582ae6f6a', rows);
  },
};
export default board;
