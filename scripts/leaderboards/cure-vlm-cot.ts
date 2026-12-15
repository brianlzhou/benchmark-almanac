// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-3.5-Turbo-0613',
    score: 15.97,
    setting: 'Text only',
    metrics: { highLevel: 33.42, chain: 40.26, backward: 47.79, forward: 39.66 },
  },
  { model: 'OFA-Large', score: 0.12, metrics: { highLevel: 17.63, chain: 0.62, backward: 0.7, forward: 20 } },
  { model: 'OFA-Huge', score: 0.06, metrics: { highLevel: 16.4, chain: 0.68, backward: 0.38, forward: 9.09 } },
  { model: 'BLIP-2-OPT-6.7B', score: 0.06, metrics: { highLevel: 14.61, chain: 0.62, backward: 0.42, forward: 10 } },
  { model: 'BLIP-2-T5-XL', score: 54.56, metrics: { highLevel: 76.82, chain: 65.66, backward: 71.03, forward: 83.1 } },
  { model: 'InstructBLIP-T5-XL', score: 54.01, metrics: { highLevel: 76.14, chain: 65.35, backward: 70.93, forward: 82.64 } },
  {
    model: 'CoTBLIP',
    score: 56.91,
    models: ['CoTBLIP', 'BLIP-2-T5-XL'],
    setting: 'SFT and RLAIF, frozen BLIP-2-T5-XL predictor',
    metrics: { highLevel: 80.05, chain: 65.66, backward: 71.09, forward: 86.67 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports overall reasoning accuracy (Ro) on 1,622 CURE instances. A case counts only if the model gets the high-level inference and every reasoning step correct. Turbo is a text-only baseline. CoTBLIP supplies rationales to a frozen BLIP-2-T5-XL predictor.',
  stats: {
    highLevel: { name: 'High-level reasoning (Rh)', unit: '%', better: 'higher' },
    chain: { name: 'All reasoning steps correct (Rcot)', unit: '%', better: 'higher' },
    backward: { name: 'Backward reasoning consistency (Cb)', unit: '%', better: 'higher' },
    forward: { name: 'Forward reasoning consistency (Cf)', unit: '%', better: 'higher' },
  },
  benchmark: 'cure-vlm-cot',
  terms: 'Results from Table 2 of arXiv:2309.04461.',
  url: 'https://arxiv.org/abs/2309.04461',
  feed: 'https://arxiv.org/pdf/2309.04461',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '9cb4db59f37702d809be291e5c05a4dd8a8def09649928d513eab374c3d8a7bb', rows);
  },
};
export default board;
