import type { Leaderboard } from './types.ts';
import { readEqArena } from '../lib/boards/eq-arena.ts';

const board: Leaderboard & { exactMetrics: string[] } = {
  benchmark: 'eq-arena-customer-care-frustration',
  url: 'https://eqarena.ai/category/customer-frustration',
  feed: 'https://eqarena.ai',
  terms:
    'EQ Arena serves the published tables in its public application bundle. The reader requests score data only and never follows audio links.',
  headline: 'The frustration rate counts eligible calls with customer pushback or increased distress.',
  stats: {
    extra1: { name: 'User Pushback', unit: '%', better: 'lower' },
    extra2: { name: 'Increased Distress', unit: '%', better: 'lower' },
    exactRate: { name: 'Rate in the model notes', unit: '%', better: 'lower' },
    positiveCalls: { name: 'Calls with customer frustration', unit: 'count' },
    eligibleCalls: { name: 'Eligible calls', unit: 'count' },
  },
  exactMetrics: ['extra1', 'extra2', 'exactRate', 'positiveCalls', 'eligibleCalls'],
  async fetch() {
    return readEqArena(board.feed, 'customer-care-frustration');
  },
};
export default board;
