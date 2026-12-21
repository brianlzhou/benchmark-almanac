// Prints the boards whose last read failed today, comma-separated, for a second try later in the same sync run.
// Many failures are a busy server or a timeout that clears within minutes (8 of 26 on 2026-11-17). Importers that
// have never read their board are tried again too (the store's `unread` list, from 2026-11-23).
// usage: node scripts/failed-boards.ts
import { pausedBoard } from '../src/lib/source-pauses.ts';
import { dataPath, readJson, today } from './lib/util.ts';

const lb = readJson<{ boards: Record<string, { url?: string; feed?: string; failed?: { date: string } }>; unread?: Record<string, { date: string }> }>(dataPath('scores', 'leaderboards.json'));
console.log([...Object.entries(lb.boards), ...Object.entries(lb.unread ?? {}).map(([id, u]) => [id, { failed: u }] as const)]
  .filter(([id, b]) => b.failed?.date === today() && !pausedBoard(lb.boards[id], id))
  .map(([id]) => id)
  .join(','));
