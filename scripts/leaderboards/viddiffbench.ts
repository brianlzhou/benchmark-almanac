// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 53.5,
    metrics: { easy: 58.3, medium: 53.2, hard: 48.9, openEasy: 45.7, openMedium: 41.5, openHard: 38.0, openAverage: 41.7 },
  },
  {
    model: 'Gemini 1.5 Pro (snapshot unspecified)',
    score: 57.7,
    metrics: { easy: 67.8, medium: 53.6, hard: 51.7, openEasy: 30.3, openMedium: 30.5, openHard: 24.1, openAverage: 28.3 },
  },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    score: 53.4,
    metrics: { easy: 57.1, medium: 50.5, hard: 52.5, openEasy: 37.8, openMedium: 34.6, openHard: 34.3, openAverage: 35.6 },
  },
  {
    model: 'LLaVA-Video',
    score: 52.3,
    metrics: { easy: 56.6, medium: 52.0, hard: 48.3, openEasy: 7.8, openMedium: 9.0, openHard: 8.5, openAverage: 8.4 },
  },
  {
    model: 'Qwen2-VL-7B',
    score: 50.4,
    metrics: { easy: 49.0, medium: 52.6, hard: 49.6, openEasy: 11.2, openMedium: 8.8, openHard: 1.6, openAverage: 7.2 },
  },
  {
    model: 'VidDiff',
    score: 56.3,
    metrics: { easy: 62.7, medium: 56.2, hard: 50.0, openEasy: 49.9, openMedium: 37.9, openHard: 38.5, openAverage: 42.1 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 gives closed-set accuracy across all three difficulty levels. Table 3 uses a different protocol on VidDiffBench. It measures open-set recall at the number of annotated differences.',
  stats: {
    openEasy: { name: 'Open · Easy', unit: '%', better: 'higher' },
    openMedium: { name: 'Open · Medium', unit: '%', better: 'higher' },
    openHard: { name: 'Open · Hard', unit: '%', better: 'higher' },
    openAverage: { name: 'Open · Average', unit: '%', better: 'higher' },
  },
  parts: {
    easy: { name: 'Easy', unit: '%', better: 'higher' },
    medium: { name: 'Medium', unit: '%', better: 'higher' },
    hard: { name: 'Hard', unit: '%', better: 'higher' },
  },
  benchmark: 'viddiffbench',
  terms: 'Results from Table 2 on page 8 and Table 3 on page 9 of arXiv:2503.07860. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2503.07860',
  feed: 'https://arxiv.org/pdf/2503.07860',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'c6445fd48abf81ad2a38902d1309fb92e0cb9c1635d9fbe223fbba8b4985c0ee', rows);
  },
};
export default board;
