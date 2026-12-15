// The PDF supplies these printed values. Check the source hash before every replay.
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Gemini-1.5 Pro (snapshot unspecified)',
    score: 72.82,
    setting: 'API, sets of 10 frames',
    metrics: { d1: 51.45, d2: 84.0, d3: 28.0, d4: 49.04, d5: 75.0, d6: 100.0, d7: 76.84, d8: 96.67, d9: 94.44 },
    open: false,
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 69.64,
    setting: 'API, sets of 10 frames',
    metrics: { d1: 55.8, d2: 68.0, d3: 40.0, d4: 50.96, d5: 64.58, d6: 84.85, d7: 83.16, d8: 93.33, d9: 86.11 },
    open: false,
  },
  {
    model: 'Video-ChatGPT',
    score: 25.08,
    metrics: { d1: 26.47, d2: 22.0, d3: 12.0, d4: 18.26, d5: 16.66, d6: 39.39, d7: 31.57, d8: 40.0, d9: 19.44 },
    open: true,
  },
  {
    model: 'TimeChat',
    score: 20.98,
    metrics: { d1: 21.73, d2: 26.0, d3: 28.0, d4: 22.11, d5: 20.83, d6: 24.2, d7: 7.3, d8: 27.58, d9: 11.11 },
    open: true,
  },
  {
    model: 'VideoChat',
    score: 16.91,
    metrics: { d1: 10.74, d2: 28.0, d3: 4.0, d4: 17.64, d5: 20.83, d6: 32.25, d7: 11.57, d8: 13.33, d9: 13.88 },
    open: true,
  },
  {
    model: 'LLaMA-VID',
    score: 16.1,
    metrics: { d1: 7.97, d2: 14.0, d3: 20.0, d4: 19.23, d5: 14.58, d6: 27.27, d7: 15.78, d8: 6.66, d9: 19.44 },
    open: true,
  },
  {
    model: 'Video-LLaMA-2',
    score: 14.25,
    metrics: { d1: 11.59, d2: 18.0, d3: 16.0, d4: 10.57, d5: 10.41, d6: 30.0, d7: 9.47, d8: 16.66, d9: 5.55 },
    open: true,
  },
  {
    model: 'MovieChat',
    score: 12.2,
    metrics: { d1: 8.69, d2: 10.0, d3: 16.0, d4: 14.42, d5: 6.25, d6: 18.18, d7: 18.51, d8: 6.66, d9: 11.11 },
    open: true,
  },
  {
    model: 'Video-LLaVA',
    score: 11.46,
    metrics: { d1: 10.86, d2: 18.0, d3: 16.0, d4: 19.23, d5: 16.66, d6: 3.03, d7: 10.52, d8: 2.77, d9: 6.06 },
    open: true,
  },
];
const board: Leaderboard = {
  headline:
    'Figure 2 gives overall accuracy across all nine datasets. The project page prints 16.00 for MovieChat on Runway Gen2, where Table 1 prints 1600. The overall result comes directly from the figure.',
  parts: {
    d1: { name: 'SORA', unit: '%', better: 'higher', group: 'Generated video' },
    d2: { name: 'OpenSORA', unit: '%', better: 'higher', group: 'Generated video' },
    d3: { name: 'Runway Gen2', unit: '%', better: 'higher', group: 'Generated video' },
    d4: { name: 'VideoLCM', unit: '%', better: 'higher', group: 'Generated video' },
    d5: { name: 'Modelscope-T2V', unit: '%', better: 'higher', group: 'Generated video' },
    d6: { name: 'Avenue', unit: '%', better: 'higher', group: 'Real video' },
    d7: { name: 'UCFCrime', unit: '%', better: 'higher', group: 'Real video' },
    d8: { name: 'UCSD-Ped1', unit: '%', better: 'higher', group: 'Real video' },
    d9: { name: 'UCSD-Ped2', unit: '%', better: 'higher', group: 'Real video' },
  },
  benchmark: 'vane-bench',
  terms:
    'Results from Figure 2 and Table 1 of arXiv:2406.10326, with the Runway Gen2 entry from the official results page (https://hananshafi.github.io/vane-benchmark/).',
  url: 'https://arxiv.org/abs/2406.10326',
  feed: 'https://arxiv.org/pdf/2406.10326',
  static: 'paper',
  async fetch() {
    const paper = await paperChartRows(board.feed, 'de14a484997ae37a835c2bac7d779ee63e2e0cd708e6345e47db26e0366bd085', rows);
    return chartRows(
      'https://hananshafi.github.io/vane-benchmark/',
      'a760980f98ad6d47ed8d77e73671e86c535806a34480ac42400e887592dfb345',
      paper,
    );
  },
};
export default board;
