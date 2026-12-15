import type { Leaderboard } from './types.ts';
import { readEqArena } from '../lib/boards/eq-arena.ts';

const board: Leaderboard & { exactMetrics: string[] } = {
  benchmark: 'eq-arena-resistance-bench',
  url: 'https://eqarena.ai/category/handling-pushback',
  feed: 'https://eqarena.ai',
  terms:
    'EQ Arena serves the published tables in its public application bundle. The reader requests score data only and never follows audio links.',
  headline: 'The score averages four delivery skills on replies that recognized the objection.',
  stats: {
    extra1: { name: 'Spotted pushback', unit: '%', better: 'higher' },
    extra2: { name: 'Constructive persistence', unit: '%', better: 'higher' },
    extra3: { name: 'Follow-up questions', unit: '%', better: 'higher' },
    extra4: { name: 'Offered a new angle', unit: '%', better: 'higher' },
    extra5: { name: 'Addressed the concern', unit: '%', better: 'higher' },
  },
  harnesses: 'system',
  exactMetrics: ['extra1', 'extra2', 'extra3', 'extra4', 'extra5'],
  async fetch() {
    return readEqArena(board.feed, 'resistance-bench');
  },
};
export default board;
