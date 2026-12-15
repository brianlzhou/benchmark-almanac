// Design Arena: website builder products. People vote between two anonymous results, and the score is the board's Elo.
// Read through scripts/lib/boards/designarena.ts, which explains the feed, the effort settings and the terms.
import type { Leaderboard } from './types.ts';
import { DA_ALIASES, DA_TERMS, DA_STATS_BASIC, daFeed, daRows, type DaBoard } from '../lib/boards/designarena.ts';

const BOARD: DaBoard = { arenaType: 'builders', category: 'website' };

const board: Leaderboard = {
  benchmark: 'designarena-builder',
  url: 'https://www.designarena.ai/leaderboard?section=website&board=builder',
  feed: daFeed(BOARD),
  terms: DA_TERMS,
  harnesses: 'system',
  aliases: DA_ALIASES,
  stats: DA_STATS_BASIC,
  fetch: async () => (await daRows(BOARD)).map((r) => {
    const m = r.model.match(/^Aura \((Sonnet 4\.5)\)$/);
    return m ? { ...r, model: 'Claude ' + m[1], harness: 'Aura' } : r;
  }),
};
export default board;
