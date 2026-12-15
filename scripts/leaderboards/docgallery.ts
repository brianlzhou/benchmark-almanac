// DocGallery tests multi-hop visual reasoning across document images.
// Reads the Results table from the official inclusionAI/DocGallery repository README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/inclusionAI/DocGallery/main/README.md';

const board: Leaderboard = {
  benchmark: 'docgallery',
  url: 'https://github.com/inclusionAI/DocGallery',
  feed: FEED,
  terms: 'Public results table published by the authors in the inclusionAI/DocGallery repository on GitHub.',
  aliases: {
    'Seed-2.1-Turbo': 'doubao-seed-2-1-turbo',
  },
  parts: {
    hops1to3: '1 to 3 hops',
    hops4to6: '4 to 6 hops',
    hops7to9: '7 to 9 hops',
    hops10plus: '10+ hops',
    withTools: 'With tools (93 questions)',
  },
  stats: {
    cappedPct: { name: 'Capped outputs', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'Model' && t[0]?.[1] === 'All');
    if (!table) throw new Error('DocGallery Results table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = r[0]?.trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const h1 = num(r[2]); if (h1 !== undefined) metrics.hops1to3 = h1;
      const h4 = num(r[3]); if (h4 !== undefined) metrics.hops4to6 = h4;
      const h7 = num(r[4]); if (h7 !== undefined) metrics.hops7to9 = h7;
      const h10 = num(r[5]); if (h10 !== undefined) metrics.hops10plus = h10;
      const tokens = num(r[6]);
      const capped = num(r[7]); if (capped !== undefined) metrics.cappedPct = capped;
      const tools = num(r[8]); if (tools !== undefined) metrics.withTools = tools;
      rows.push({
        model,
        score,
        ...(tokens !== undefined ? { tokens } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 15);
  },
};

export default board;
