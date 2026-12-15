import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// AI City Challenge 2026 final verified results, Track 1, 3D HOTA (%) column.
const rows: LeaderboardRow[] = [
  { model: 'EVA', setting: 'AI City 2026 · Track 1', score: 56.5447, submitter: 'EVA', metrics: {} },
  { model: 'SKKU-AL-T1', setting: 'AI City 2026 · Track 1', score: 48.2336, submitter: 'SKKU-AL-T1', metrics: {} },
  { model: 'Playbox', setting: 'AI City 2026 · Track 1', score: 38.0105, submitter: 'Playbox', metrics: {} },
  { model: 'VTX_QDTers', setting: 'AI City 2026 · Track 1', score: 34.1845, submitter: 'VTX_QDTers', metrics: {} },
  { model: 'TU-YMLab', setting: 'AI City 2026 · Track 1', score: 25.8837, submitter: 'TU-YMLab', metrics: {} },
];

const board: Leaderboard = {
  benchmark: 'physical-ai-smart-spaces',
  url: 'https://www.aicitychallenge.org/2026-challenge-winners/',
  feed: 'https://www.aicitychallenge.org/2026-challenge-winners/',
  terms: 'The authors report the results in the official AI City Challenge results.',
  static: 'paper',
  headline:
    'Official AI City Challenge 2026 Track 1 score for 3D multi-camera detection and tracking on the real-world test set. The organizer reports final 3D HOTA percentages by team.',
  harnesses: 'system',
  async fetch() {
    return paperChartRows(board.feed, 'a33f5de65f0f78f1b64c4ffd1d4894422bb3d1d7d2e9e5300dd424e233b2d211', rows);
  },
};
export default board;
