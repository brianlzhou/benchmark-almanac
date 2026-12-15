import type { Leaderboard } from './types.ts';
import { readEqArena } from '../lib/boards/eq-arena.ts';

const board: Leaderboard & { exactMetrics: string[] } = {
  benchmark: 'eq-arena-customer-care-task-completion',
  url: 'https://eqarena.ai/category/task-completion',
  feed: 'https://eqarena.ai',
  terms:
    'EQ Arena serves the published tables in its public application bundle. The reader requests score data only and never follows audio links.',
  headline: 'The completion rate counts calls where the agent fulfilled every feasible request.',
  stats: {
    exactRate: { name: 'Rate in the model notes', unit: '%', better: 'higher' },
    positiveCalls: { name: 'Completed calls', unit: 'count' },
    eligibleCalls: { name: 'Eligible calls', unit: 'count' },
  },
  exactMetrics: ['exactRate', 'positiveCalls', 'eligibleCalls'],
  async fetch() {
    return readEqArena(board.feed, 'customer-care-task-completion');
  },
};
export default board;
