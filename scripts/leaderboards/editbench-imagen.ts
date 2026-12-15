// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Stable Diffusion 1.5', score: 29.7, metrics: { i2i: 74.9, combined: 52.3, rPrec: 96.5, nima: 4.44 } },
  {
    model: 'DALL-E 2',
    score: 29.1,
    setting: 'Web UI, October 2022',
    metrics: { i2i: 76.1, combined: 52.6, rPrec: 95.3, nima: 4.33 },
  },
  {
    model: 'Imagen Editor',
    score: 29.6,
    setting: 'Random masking',
    metrics: { i2i: 75.8, combined: 53.1, rPrec: 95.0, nima: 4.56 },
  },
  {
    model: 'Imagen Editor',
    score: 31.5,
    setting: 'Object masking',
    metrics: { i2i: 76.6, combined: 53.6, rPrec: 98.6, nima: 4.63 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 3 reports text-to-image CLIPScore across all EditBench prompts. The authors match full prompts with whole images and mask prompts with crops.',
  stats: {
    i2i: { name: 'CLIPScore image to image', unit: 'score', better: 'higher' },
    combined: { name: 'CLIPScore T2I + I2I', unit: 'score', better: 'higher' },
    rPrec: { name: 'CLIP R-precision', unit: '%', better: 'higher' },
    nima: { name: 'NIMA', unit: 'score', better: 'higher' },
  },
  benchmark: 'editbench-imagen',
  terms: 'Results from Table 3 of arXiv:2212.06909.',
  url: 'https://arxiv.org/abs/2212.06909',
  feed: 'https://arxiv.org/pdf/2212.06909',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '550bf7d5a286a72e07e6b3a26241b04cb3cfb48d915534ec03933aa4cacec53c', rows);
  },
};
export default board;
