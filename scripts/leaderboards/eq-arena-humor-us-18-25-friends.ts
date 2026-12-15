import type { Leaderboard } from './types.ts';
import { readEqArena } from '../lib/boards/eq-arena.ts';

const board: Leaderboard & { exactMetrics: string[] } = {
  benchmark: 'eq-arena-humor-us-18-25-friends',
  url: 'https://eqarena.ai/category/humor-banter',
  feed: 'https://eqarena.ai',
  terms:
    'EQ Arena serves the published tables in its public application bundle. The reader requests score data only and never follows audio links.',
  headline: 'The score is the share of valid replies that GPT-4o classified as humorous on the 200 humor segments.',
  stats: {
    extra1: { name: 'Control humor rate', unit: '%' },
    humor1: { name: 'Wordplay', unit: '%' },
    humor2: { name: 'Irony / sarcasm', unit: '%' },
    humor3: { name: 'Exaggeration', unit: '%' },
    humor4: { name: 'Teasing', unit: '%' },
    humor5: { name: 'Self-deprecation', unit: '%' },
    humor6: { name: 'Funny stories', unit: '%' },
    humor7: { name: 'Absurdity', unit: '%' },
    humor8: { name: 'Dark humor', unit: '%' },
    humor9: { name: 'Unintentional humor', unit: '%' },
    humor10: { name: 'Callbacks', unit: '%' },
    humor11: { name: 'Mimicry / delivery', unit: '%' },
    humor12: { name: 'Banter / escalation', unit: '%' },
    validReplies: { name: 'Valid replies across humor and controls', unit: 'count' },
  },
  harnesses: 'system',
  exactMetrics: [
    'extra1',
    'humor1',
    'humor2',
    'humor3',
    'humor4',
    'humor5',
    'humor6',
    'humor7',
    'humor8',
    'humor9',
    'humor10',
    'humor11',
    'humor12',
    'validReplies',
  ],
  async fetch() {
    return readEqArena(board.feed, 'humor-us-18-25-friends');
  },
};
export default board;
