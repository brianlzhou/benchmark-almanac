// Cosmos QA tests commonsense reading comprehension over everyday narratives (35.6K questions).
// Reads the official leaderboard HTML table on the Cosmos QA project site.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const url = 'https://wilburone.github.io/cosmos/';

const strip = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

const board: Leaderboard = {
  benchmark: 'cosmos-qa',
  url,
  feed: url,
  terms: 'The Cosmos QA authors publish the official test leaderboard HTML table at https://wilburone.github.io/cosmos/.',
  async fetch() {
    const html = await (await fetch(url)).text();
    const table = html.match(/<table[^>]*performanceTable[\s\S]*?<\/table>/i)?.[0];
    if (!table) throw new Error('Missing Cosmos QA performanceTable');
    const rows: LeaderboardRow[] = [];
    for (const m of table.matchAll(/<tr([^>]*)>([\s\S]*?)<\/tr>/gi)) {
      if (/human-row/i.test(m[1])) continue;
      const cells = [...m[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => c[1]);
      if (cells.length < 3) continue;
      const modelCell = cells[1];
      const model = strip(modelCell.replace(/<p[^>]*class="institution"[\s\S]*?<\/p>/i, '').replace(/<a[\s\S]*?<\/a>/gi, ''));
      if (!model || /^human\b/i.test(model)) continue;
      const org = modelCell.match(/<p[^>]*class="institution"[^>]*>([\s\S]*?)<\/p>/i)?.[1];
      const submitter = org ? strip(org).replace(/，/g, ', ') : undefined;
      const href = modelCell.match(/<a[^>]+href="(https?:\/\/[^"]+)"/i)?.[1];
      const score = Number(strip(cells[2]));
      if (!Number.isFinite(score)) continue;
      rows.push({
        model,
        score,
        ...(submitter ? { submitter } : {}),
        ...(href ? { link: href } : {}),
      });
    }
    return checked(rows, 5);
  },
};

export default board;
