// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'GPT-Image-2', score: 1.37, metrics: { hallucination: 9.9 }, open: false },
  { model: 'HunyuanImage-3.0', score: 0.69, metrics: { hallucination: 15.1 }, open: true },
  { model: 'NanoBananaPro', score: 0.59, metrics: { hallucination: 8.4 }, open: false },
  { model: 'Step1X-Image-Edit', score: 0.02, metrics: { hallucination: 10.9 }, open: true },
  { model: 'Seedream 4.5', score: -0.04, metrics: { hallucination: 28.8 }, open: false },
  { model: 'Flux2-Image-Edit', score: -0.16, metrics: { hallucination: 21.9 }, open: true },
  { model: 'LongCat-Image-Edit', score: -0.2, metrics: { hallucination: 17.7 }, open: true },
  { model: 'NanoBanana', score: -0.45, metrics: { hallucination: 7.9 }, open: false },
  { model: 'Qwen-Image-Edit', score: -0.52, metrics: { hallucination: 20.2 }, open: true },
  { model: 'BAGEL', score: -1.52, metrics: { hallucination: 51.2 }, open: true },
];
const board: Leaderboard = {
  headline:
    'The authors report mean Bradley–Terry preference scores and hallucination rates for ten image restoration models across 16 tasks. A panel of human reviewers compared restored outputs.',
  stats: { hallucination: { name: 'Hallucination rate', unit: '%', better: 'lower' } },
  benchmark: 'll-bench-low-level',
  terms: 'Results from Figure 4 of arXiv:2606.02535. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2606.02535',
  feed: 'https://arxiv.org/pdf/2606.02535',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'ef5c8fa5a6505976a02ace1891bc8e1f776aa6f4b26a84c74356436117dc6730', rows);
  },
};
export default board;
