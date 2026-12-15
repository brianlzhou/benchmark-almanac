// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Imagen',
    score: 0.98,
    setting: 'Best of four images',
    metrics: { dogs: 0.28, foods: 0.26, landmarks: 0.27, birds: 0.84, characters: 0.1, broader: 0.54 },
  },
  {
    model: 'DALL-E 2',
    score: 0.98,
    setting: 'Best of four images',
    metrics: { dogs: 0.6, foods: 0.47, landmarks: 0.36, birds: 0.82, characters: 0.08, broader: 0.58 },
  },
  {
    model: 'Stable Diffusion (version unspecified)',
    score: 0.92,
    setting: 'Best of four images',
    metrics: { dogs: 0.16, foods: 0.24, landmarks: 0.24, birds: 0.68, characters: 0.08, broader: 0.46 },
  },
  {
    model: 'Re-Imagen (K=2)',
    score: 0.98,
    setting: 'Best of four images',
    metrics: { dogs: 0.8, foods: 0.8, landmarks: 0.82, birds: 0.92, characters: 0.54, broader: 0.8 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 gives photorealism across all EntityDrawBench categories on a 0–1 scale. Human raters evaluated the best of four images. The paper reports faithfulness separately for each category.',
  stats: {
    dogs: { name: 'Dogs faithfulness', unit: 'score', better: 'higher' },
    foods: { name: 'Foods faithfulness', unit: 'score', better: 'higher' },
    landmarks: { name: 'Landmarks faithfulness', unit: 'score', better: 'higher' },
    birds: { name: 'Birds faithfulness', unit: 'score', better: 'higher' },
    characters: { name: 'Characters faithfulness', unit: 'score', better: 'higher' },
    broader: { name: 'Broader entities faithfulness', unit: 'score', better: 'higher' },
  },
  benchmark: 'entitydrawbench',
  terms: 'Results from Table 2 of arXiv:2209.14491.',
  url: 'https://arxiv.org/abs/2209.14491',
  feed: 'https://arxiv.org/pdf/2209.14491',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'e682e9634bf92aa72cb92ec5f9a169dc4b689f1331b49721159baf891e76b0f4', rows);
  },
};
export default board;
