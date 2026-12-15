// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'InternVideo', setting: 'Backbone', score: 51.3, metrics: { egoAA: 58.8, egoVR: 46.2, ssvAA: 51.8, ssvVR: 48.3 } },
  {
    model: 'InternVideo + KP-Transformer',
    setting: 'VTC',
    score: 64.3,
    metrics: { trainable: 8.4, ratio: 1.8, egoAA: 68.2, egoVR: 62.8, ssvAA: 65.5, ssvVR: 60.6 },
  },
  {
    model: 'InternVideo + KP-Perceiver',
    setting: 'VTC',
    score: 67.7,
    metrics: { trainable: 4.2, ratio: 0.9, egoAA: 66.5, egoVR: 63.6, ssvAA: 69.8, ssvVR: 71 },
  },
  {
    model: 'InternVideo + KP-Perceiver',
    setting: 'VTC+DVDM',
    score: 85.9,
    metrics: { trainable: 4.2, ratio: 0.9, egoAA: 90.1, egoVR: 75.5, ssvAA: 90.7, ssvVR: 87.4 },
  },
  { model: 'Clip-ViP', setting: 'Backbone', score: 57, metrics: { egoAA: 49.3, egoVR: 55, ssvAA: 70.2, ssvVR: 53.6 } },
  {
    model: 'Clip-ViP + KP-Transformer',
    setting: 'VTC',
    score: 60.5,
    metrics: { trainable: 3.9, ratio: 2.6, egoAA: 61.9, egoVR: 53.4, ssvAA: 72.2, ssvVR: 54.3 },
  },
  {
    model: 'Clip-ViP + KP-Perceiver',
    setting: 'VTC',
    score: 59.2,
    metrics: { trainable: 2.4, ratio: 1.6, egoAA: 61.9, egoVR: 54.6, ssvAA: 71.5, ssvVR: 48.8 },
  },
  {
    model: 'Clip-ViP + KP-Perceiver',
    setting: 'VTC+DVDM',
    score: 75.4,
    metrics: { trainable: 2.4, ratio: 1.6, egoAA: 89.3, egoVR: 56.9, ssvAA: 89.3, ssvVR: 66 },
  },
  { model: 'Singularity', setting: 'Backbone', score: 48.9, metrics: { egoAA: 47, egoVR: 50.1, ssvAA: 48.9, ssvVR: 49.6 } },
  {
    model: 'Singularity + KP-Transformer',
    setting: 'VTC',
    score: 55.9,
    metrics: { trainable: 3.9, ratio: 1.8, egoAA: 61.9, egoVR: 48.2, ssvAA: 63.8, ssvVR: 49.5 },
  },
  {
    model: 'Singularity + KP-Perceiver',
    setting: 'VTC',
    score: 55.3,
    metrics: { trainable: 1.3, ratio: 0.6, egoAA: 60.3, egoVR: 46.1, ssvAA: 63.3, ssvVR: 51.5 },
  },
  {
    model: 'Singularity + KP-Perceiver',
    setting: 'VTC+DVDM',
    score: 73.5,
    metrics: { trainable: 1.3, ratio: 0.6, egoAA: 83.8, egoVR: 58.9, ssvAA: 82.4, ssvVR: 68.8 },
  },
];
const board: Leaderboard = {
  headline:
    'The authors report average accuracy across both Action Antonym and Video Reversal on Ego4D and SSv2. Each learned Knowledge Patcher and training objective stays distinct from the unmodified backbone.',
  parts: {
    egoAA: { name: 'Ego4D action antonym', unit: '%', better: 'higher' },
    egoVR: { name: 'Ego4D video reversal', unit: '%', better: 'higher' },
    ssvAA: { name: 'SSv2 action antonym', unit: '%', better: 'higher' },
    ssvVR: { name: 'SSv2 video reversal', unit: '%', better: 'higher' },
  },
  stats: {
    trainable: { name: 'Trainable patcher parameters', unit: 'millions' },
    ratio: { name: 'Patcher parameters relative to backbone', unit: '%' },
  },
  benchmark: 'actionbench',
  terms: 'Results from Table 1 of arXiv:2305.10683.',
  url: 'https://arxiv.org/abs/2305.10683',
  feed: 'https://arxiv.org/pdf/2305.10683',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'a80dcc46b070db8e19649d05730e6543baa8bd03cb47b076a428f68b5c64f0d4', rows);
  },
};
export default board;
