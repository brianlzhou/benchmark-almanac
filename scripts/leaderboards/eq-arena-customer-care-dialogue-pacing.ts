import type { Leaderboard } from './types.ts';
import { readEqArena } from '../lib/boards/eq-arena.ts';

const board: Leaderboard & { exactMetrics: string[] } = {
  benchmark: 'eq-arena-customer-care-dialogue-pacing',
  url: 'https://eqarena.ai/category/dialogue-pacing',
  feed: 'https://eqarena.ai',
  terms:
    'EQ Arena serves the published tables in its public application bundle. The reader requests score data only and never follows audio links.',
  headline: 'The score gives equal weight to similarity in understanding, guidance and speaking style.',
  stats: {
    extra1: { name: 'Understanding', unit: '%', better: 'higher' },
    extra2: { name: 'Guidance', unit: '%', better: 'higher' },
    extra3: { name: 'Speaking Style', unit: '%', better: 'higher' },
    measure1: { name: 'Verbal acknowledgment', unit: '%' },
    measure2: { name: 'Attentive empathy', unit: '%' },
    measure3: { name: 'Affective empathy', unit: '%' },
    measure4: { name: 'Cognitive empathy', unit: '%' },
    measure5: { name: 'Asks for details', unit: '%' },
    measure6: { name: 'Paraphrases concern', unit: '%' },
    measure7: { name: 'Shows attentiveness', unit: '%' },
    measure8: { name: 'Explains issues', unit: '%' },
    measure9: { name: 'Anticipates needs', unit: '%' },
    measure10: { name: 'Identifies preferences', unit: '%' },
    measure11: { name: 'Offers emotional support', unit: '%' },
    measure12: { name: 'Paraphrases user', unit: '%' },
    measure13: { name: 'Words per turn', unit: 'count' },
    measure14: { name: 'Speech-time share', unit: '%' },
    measure15: { name: 'Pause rate (per second)', unit: 'score' },
    measure16: { name: 'Lexical concreteness', unit: 'score' },
  },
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
    'measure14',
    'measure15',
    'measure16',
  ],
  async fetch() {
    return readEqArena(board.feed, 'customer-care-dialogue-pacing');
  },
};
export default board;
