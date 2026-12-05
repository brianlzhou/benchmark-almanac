import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://arxiv.org/html/2206.01062';
export default {
  benchmark: 'doclaynet', url: feed, feed, static: 'paper', terms: PAPER_TERMS,
  async fetch() {
    const ts = paperTables(await paperHtml(feed)).map(grid).filter(t => t[0]?.includes('MRCNN') && t.some(r => r[0] === 'All'));
    if (ts.length !== 1) throw new Error('DocLayNet baseline table changed');
    const t = ts[0], all = t.find(r => r[0] === 'All')!;
    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < t[0].length; i++) {
      const metrics: Record<string, number> = {};
      for (const r of t.slice(2).filter(r => r[0] !== 'All')) {
        const key = r[0].toLowerCase().replace(/[^a-z]+/g, '_');
        metrics[key] = numberCell(r[i]);
        this.parts![key] = r[0];
      }
      rows.push({ model: `${t[0][i]} ${t[1][i]}`, score: numberCell(all[i]), metrics });
    }
    return checked(rows, 4);
  },
  parts: {} as Record<string, string>,
} satisfies Leaderboard;
