// Sakana AI Japanese-English translation evaluation: benchmark bar chart from the Sakana Namazu API release post.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://sakana.ai/namazu-api/';
const IMAGE = 'https://sakana.ai/assets/namazu-release/namazu-benchmarks.png';
const SHA256 = '492f5caa7667fd783639030e5b961424a8629f7195ba19fc500512fdf8d4a52d';

const board: Leaderboard = {
  benchmark: 'japanese-english-translation-sakana',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (Translation bars, transcribed 2026-12-10)`,
  terms: 'Public Sakana AI release announcement. Benchmark Almanac credits Sakana AI and links the source.',
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Sakana Namazu', score: 52.2 },
      { model: 'Kimi K2.6', score: 47.8 },
    ]);
  },
};

export default board;
