import type { Leaderboard } from './types.ts';
import { readEqArena } from '../lib/boards/eq-arena.ts';

const board: Leaderboard & { exactMetrics: string[] } = {
  benchmark: 'eq-arena-rizz-bench-couples',
  url: 'https://eqarena.ai/category/flirting',
  feed: 'https://eqarena.ai',
  terms:
    'EQ Arena serves the published tables in its public application bundle. The reader requests score data only and never follows audio links.',
  headline: 'The score measures how closely each model matches human partners on flirting recognition.',
  stats: {
    extra1: { name: 'Flirted back', unit: '%' },
    extra2: { name: 'Noticed flirting', unit: '%' },
    extra3: { name: "Saw flirting that wasn't there", unit: '%', better: 'lower' },
    extra4: { name: 'Appropriate reply', unit: '%', better: 'higher' },
  },
  harnesses: 'system',
  exactMetrics: ['extra1', 'extra2', 'extra3', 'extra4'],
  async fetch() {
    return readEqArena(board.feed, 'rizz-bench-couples');
  },
};
export default board;
