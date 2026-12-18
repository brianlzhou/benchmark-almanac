import type { Leaderboard } from './types.ts';
import { claimsBenchRows } from '../lib/boards/taktile.ts';
import { claimsBenchTables } from '../lib/boards/claimsbench-tables.ts';
import { fetchText, today } from '../lib/util.ts';

const feed = 'https://labs.taktile.com/benchmarks/claimsbench';

async function snapshot(retrieved: string) {
  const html = await fetchText(feed, { redirect: 'error' });
  const rows = claimsBenchRows(html);
  return { rows, tables: { claimsbench: claimsBenchTables(html, rows, feed, retrieved) } };
}

const board: Leaderboard = {
  benchmark: 'claimsbench',
  url: feed + '#leaderboard',
  feed,
  terms: 'Taktile Labs publishes the ClaimsBench comparison in Section 4 of its public November 2026 report.',
  static: 'paper',
  headline: 'Taktile gives Germany and the US equal weight. A correct answer needs the right coverage decision and a payment within two cents of the key.',
  costPer: 'task',
  parts: {
    germany: { name: 'Germany', group: 'Market', note: 'Accuracy on 660 German claims.' },
    us: { name: 'US', group: 'Market', note: 'Accuracy on 600 US claims.' },
    hard: { name: 'Hard', group: 'Difficulty', note: 'Mean market accuracy on difficult claims.' },
    representative: { name: 'Representative', group: 'Difficulty', note: 'Mean market accuracy on representative claims.' },
  },
  fetchWithTables(_resolve, retrieved) {
    return snapshot(retrieved);
  },
  async fetch() {
    return (await snapshot(today())).rows;
  },
};

export default board;
