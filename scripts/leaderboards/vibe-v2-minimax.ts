// MiniMax VIBE-V2: comparison chart in the MiniMax M3 launch blog post.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://www.minimax.io/blog/minimax-m3';
const IMAGE = 'https://filecdn.minimax.chat/public/20260619-222405-1781879125997.png';
const SHA256 = 'bf9e5f12d89f1804fed3e5b7629ff4f5d15615701da406fcfadd06c481a6ca58';

const board: Leaderboard = {
  benchmark: 'vibe-v2-minimax',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (VIBE V2 panel, transcribed 2026-12-10)`,
  terms: 'Public MiniMax launch post chart. Benchmark Almanac credits MiniMax and links the source.',
  aliases: {
    M3: 'minimax-m3',
    'Opus 4.7': 'claude-opus-4-7',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Opus 4.7', score: 55.8, harness: 'Claude Code' },
      { model: 'GPT 5.5', score: 50.5, harness: 'Claude Code' },
      { model: 'M3', score: 50.1, harness: 'Claude Code' },
      { model: 'Gemini 3.1 Pro', score: 28.0, harness: 'Claude Code' },
    ]);
  },
};

export default board;
