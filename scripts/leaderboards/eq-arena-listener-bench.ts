import type { Leaderboard } from './types.ts';
import { readEqArena } from '../lib/boards/eq-arena.ts';

const board: Leaderboard & { exactMetrics: string[] } = {
  benchmark: 'eq-arena-listener-bench',
  url: 'https://eqarena.ai/category/listening',
  feed: 'https://eqarena.ai',
  terms:
    'EQ Arena serves the published tables in its public application bundle. The reader requests score data only and never follows audio links.',
  headline: 'The listening score compares model and human behavior in 239 windows of 90 seconds each.',
  parts: {
    extra1: { name: 'Peer support', unit: '%', better: 'higher' },
    extra2: { name: 'Friends chat', unit: '%', better: 'higher' },
  },
  stats: {
    measure1: { name: 'Peer support · Backchannels (per minute)', unit: 'score' },
    measure2: { name: 'Peer support · Full turns', unit: 'count' },
    measure3: { name: 'Peer support · Talk share', unit: '%' },
    measure4: { name: 'Peer support · Response gap', unit: 'seconds' },
    measure5: { name: 'Peer support · Mid-speech turns', unit: '%' },
    measure6: { name: 'Friends chat · Backchannels (per minute)', unit: 'score' },
    measure7: { name: 'Friends chat · Full turns', unit: 'count' },
    measure8: { name: 'Friends chat · Talk share', unit: '%' },
    measure9: { name: 'Friends chat · Response gap', unit: 'seconds' },
    measure10: { name: 'Friends chat · Mid-speech turns', unit: '%' },
  },
  harnesses: 'system',
  exactMetrics: [
    'measure1',
    'measure2',
    'measure3',
    'measure4',
    'measure5',
    'measure6',
    'measure7',
    'measure8',
    'measure9',
    'measure10',
    'extra1',
    'extra2',
  ],
  async fetch() {
    return readEqArena(board.feed, 'listener-bench');
  },
};
export default board;
