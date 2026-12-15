import type { Leaderboard } from './types.ts';
import { readEqArena } from '../lib/boards/eq-arena.ts';

const board: Leaderboard & { exactMetrics: string[] } = {
  benchmark: 'eq-arena-sales-voice-delivery',
  url: 'https://eqarena.ai/category/sales-voice-delivery',
  feed: 'https://eqarena.ai',
  terms:
    'EQ Arena serves the published tables in its public application bundle. The reader requests score data only and never follows audio links.',
  headline: 'The score compares timing, pitch and energy with human salespeople on 212 paired moments.',
  stats: {
    extra1: { name: 'Timing', unit: '%', better: 'higher' },
    extra2: { name: 'Pitch', unit: '%', better: 'higher' },
    extra3: { name: 'Energy', unit: '%', better: 'higher' },
    measure1: { name: 'Reply gap', unit: 'seconds' },
    measure2: { name: 'Speaking pace (words per second)', unit: 'score' },
    measure3: { name: 'Time spent pausing', unit: '%' },
    measure4: { name: 'Pause length variation', unit: 'seconds' },
    measure5: { name: 'Reply gap variation', unit: 'seconds' },
    measure6: { name: 'Pitch range (semitones)', unit: 'score' },
    measure7: { name: 'Pitch movement within replies (semitones)', unit: 'score' },
    measure8: { name: 'Pitch variation across replies (semitones)', unit: 'score' },
    measure9: { name: 'Falling endings', unit: '%' },
    measure10: { name: 'Vocal energy closeness', unit: '%' },
    measure11: { name: 'Assertiveness closeness', unit: '%' },
    measure12: { name: 'Opening pitch jump (semitones)', unit: 'score' },
    measure13: { name: 'Loudness emphasis (decibels)', unit: 'score' },
  },
  harnesses: 'system',
  exactMetrics: [
    'extra1',
    'extra2',
    'extra3',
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
    'measure11',
    'measure12',
    'measure13',
  ],
  async fetch() {
    return readEqArena(board.feed, 'sales-voice-delivery');
  },
};
export default board;
