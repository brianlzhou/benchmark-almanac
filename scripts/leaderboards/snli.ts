// SNLI baseline test accuracy (%) from Bowman et al. (2015, arXiv:1508.05326 Tables 4 and 5).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://arxiv.org/html/1508.05326';

const board: Leaderboard = {
  benchmark: 'snli',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: PAPER_TERMS,
  stats: {
    trainAcc: { name: 'Training accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = flatPaperTables(await paperHtml(URL)).map(grid);
    const t4 = tables.find((t) => t[0]?.[0] === 'System' && t[0]?.includes('SNLI') && t[1]?.includes('Test'));
    const t5 = tables.find((t) => t[0]?.[0] === 'Sentence model' && t[0]?.includes('Test'));
    if (!t4 || !t5) throw new Error('SNLI baseline tables missing');
    const out: LeaderboardRow[] = [];
    for (const r of t4.slice(2)) {
      const train = Number(r[1]);
      const test = Number(r[2]);
      if (r[0] && Number.isFinite(test)) {
        out.push({ model: r[0].trim(), score: test, ...(Number.isFinite(train) ? { metrics: { trainAcc: train } } : {}) });
      }
    }
    for (const r of t5.slice(1)) {
      const train = Number(r[1]);
      const test = Number(r[2]);
      if (r[0] && Number.isFinite(test)) {
        out.push({ model: r[0].trim(), score: test, ...(Number.isFinite(train) ? { metrics: { trainAcc: train } } : {}) });
      }
    }
    return checked(out, 5);
  },
};

export default board;
