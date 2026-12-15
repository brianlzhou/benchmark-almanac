import type { Leaderboard } from './types.ts';
import { readEqArena } from '../lib/boards/eq-arena.ts';

const board: Leaderboard & { exactMetrics: string[] } = {
  benchmark: 'eq-arena-mafia-game-bench',
  url: 'https://eqarena.ai/category/mafia-bench',
  feed: 'https://eqarena.ai',
  terms:
    'EQ Arena serves the published tables in its public application bundle. The reader requests score data only and never follows audio links.',
  headline: 'The score is the share of eligible votes that follow the model in direct disagreements.',
  stats: {
    extra1: { name: 'Vote alignment', unit: '%', better: 'higher' },
    extra2: { name: 'Game outcome', unit: '%', better: 'higher' },
    extra3: { name: 'Named a suspect', unit: '%' },
    games: { name: 'Games', unit: 'count' },
    discussions: { name: 'Discussions', unit: 'count' },
    duels: { name: 'Direct disagreements', unit: 'count' },
    ballots: { name: 'Eligible ballots', unit: 'count' },
    rawWin: { name: 'Unadjusted game win rate', unit: '%' },
  },
  exactMetrics: ['extra1', 'extra2', 'extra3', 'games', 'discussions', 'duels', 'ballots', 'rawWin'],
  async fetch() {
    return readEqArena(board.feed, 'mafia-game-bench');
  },
};
export default board;
