// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Video-R1-7B', score: 68.1, metrics: { temporal: 61.4, goal: 85.0, plot: 62.0, spatial: 58.5 }, params: 7 },
  {
    model: 'Gemini-1.5-Pro (snapshot unspecified)',
    score: 69.3,
    metrics: { temporal: 65.4, goal: 81.9, plot: 67.8, spatial: 53.3 },
  },
  { model: 'LongVILA-7B', score: 62.7, metrics: { temporal: 58.0, goal: 80.2, plot: 57.1, spatial: 46.7 }, params: 7 },
  { model: 'LongVILA-R1-7B', score: 72.0, metrics: { temporal: 68.1, goal: 85.7, plot: 70.6, spatial: 53.3 }, params: 7 },
  { model: 'LongVILA-1.5B', params: 1.5, setting: '16 frames', score: 55.7 },
  { model: 'LongVILA-1.5B', params: 1.5, setting: '32 frames', score: 56.4 },
  { model: 'LongVILA-1.5B', params: 1.5, setting: '64 frames', score: 58.1 },
  { model: 'LongVILA-1.5B', params: 1.5, setting: '128 frames', score: 60.5 },
  { model: 'LongVILA-1.5B', params: 1.5, setting: '256 frames', score: 60.7 },
  { model: 'LongVILA-1.5B', params: 1.5, setting: '512 frames', score: 60.2 },
  { model: 'LongVILA-R1-1.5B', params: 1.5, setting: '16 frames', score: 55.9 },
  { model: 'LongVILA-R1-1.5B', params: 1.5, setting: '32 frames', score: 56.7 },
  { model: 'LongVILA-R1-1.5B', params: 1.5, setting: '64 frames', score: 61.9 },
  { model: 'LongVILA-R1-1.5B', params: 1.5, setting: '128 frames', score: 62.6 },
  { model: 'LongVILA-R1-1.5B', params: 1.5, setting: '256 frames', score: 64.1 },
  { model: 'LongVILA-R1-1.5B', params: 1.5, setting: '512 frames', score: 64.3 },
  { model: 'LongVILA-1.5B', params: 1.5, setting: 'CoT-SFT skipped, RL skipped', score: 58.1 },
  { model: 'LongVILA-1.5B training variant', params: 1.5, setting: 'CoT-SFT authors’ data, RL skipped', score: 60.2 },
  { model: 'LongVILA-1.5B training variant', params: 1.5, setting: 'CoT-SFT skipped, RL authors’ data', score: 52.4 },
  { model: 'LongVILA-1.5B training variant', params: 1.5, setting: 'CoT-SFT other data, RL skipped', score: 59.1 },
  { model: 'LongVILA-1.5B training variant', params: 1.5, setting: 'CoT-SFT other data, RL other data', score: 59.4 },
  { model: 'LongVILA-R1-1.5B', params: 1.5, setting: 'CoT-SFT authors’ data, RL authors’ data', score: 61.9 },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports overall accuracy on 1,000 LongVideo-Reason-eval questions with four reasoning categories. Table 4 varies the number of frames. Table 5 varies the training stages from a LongVILA-1.5B starting point. Two scores also occur at 64 frames in Table 4. Table 5 gives no frame count.',
  parts: {
    temporal: { name: 'Temporal', unit: '%', better: 'higher' },
    goal: { name: 'Goal and purpose', unit: '%', better: 'higher' },
    plot: { name: 'Plot and narrative', unit: '%', better: 'higher' },
    spatial: { name: 'Spatial', unit: '%', better: 'higher' },
  },
  benchmark: 'longvideo-reason',
  terms:
    'Results from Section 6.1 and Table 2 (page 8), Section 6.2 and Tables 4–5 (pages 8–9) of arXiv:2507.07966. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2507.07966',
  feed: 'https://arxiv.org/pdf/2507.07966',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '0e677054d9d622c2aa453efb276678248f819dbf21b2bbbe21a63ac1804d3dc2', rows);
  },
};
export default board;
