import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { OPEN_TTS_FEED, OPEN_TTS_PARTS, OPEN_TTS_STATS, OPEN_TTS_TERMS } from '../lib/boards/open-tts.ts';
import { editionTables, getGrid, id, parseGrid, url } from '../lib/boards/open-tts-edition.ts';
import { today } from '../lib/util.ts';

// This release supplies no per-run dates. Pin every parsed label and value in both
// views instead. The Space also rotates example clips, which are outside the table.
const reviewed = {
  fixed: '4e1f33c39511b1ba07c06b3ca0289ac453828b178e0902fd721c2202835bcfdc',
  cloning: '6bfda0e4caf7616b6ba4d982dcd0bc5215cd5eb58958f289d9ed5089a80a5c7d',
};

async function load(resolve: (name: string) => string | undefined, retrieved: string) {
  const rows: LeaderboardRow[] = [], tables: MeasureTable[] = [];
  for (const clone of [false, true]) {
    const all = parseGrid(await getGrid('all', clone), 'all', clone);
    const en = parseGrid(await getGrid('en', clone), 'en', clone);
    const digest = createHash('sha256').update(JSON.stringify([all, en])).digest('hex');
    if (digest !== (clone ? reviewed.cloning : reviewed.fixed)) {
      throw new Error('Review the Open TTS 1.11.1 results');
    }
    const snapshot = editionTables(all, en, clone, resolve, retrieved);
    rows.push(...snapshot.rows);
    tables.push(...snapshot.tables);
  }
  return { rows, tables: { [id]: tables } };
}

const board: Leaderboard = {
  benchmark: id, url, feed: OPEN_TTS_FEED, terms: OPEN_TTS_TERMS,
  headline: 'The publisher ranks only entries with results in all 36 languages. English rankings and partial results appear in the separate tables.',
  parts: OPEN_TTS_PARTS, stats: OPEN_TTS_STATS,
  fetchWithTables: load,
  async fetch() { return (await load(() => undefined, today())).rows; },
};
export default board;
