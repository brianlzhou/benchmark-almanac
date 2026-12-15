// ChID evaluates Chinese idiom cloze-style reading comprehension across in-domain and out-of-domain splits.
// Reads Table 9 from the ChID arXiv HTML paper, using Test accuracy (%) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1906.01265';

const board: Leaderboard = {
  benchmark: 'chid',
  url: 'https://arxiv.org/abs/1906.01265',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    dev: 'Dev',
    ran: 'Ran',
    sim: 'Sim',
    out: 'Out-of-domain',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find((t) => t.length === 6 && t[0]?.join('|') === '|Dev|Test|Ran|Sim|Out');
    if (!table) throw new Error('ChID Table 9 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = r[0]?.trim();
      if (!model || /^(?:Human|\\kappa)$/i.test(model)) continue;
      const test = num(r[2]);
      if (test === undefined) continue;
      const metrics: Record<string, number> = {};
      const dev = num(r[1]); if (dev !== undefined) metrics.dev = dev;
      const ran = num(r[3]); if (ran !== undefined) metrics.ran = ran;
      const sim = num(r[4]); if (sim !== undefined) metrics.sim = sim;
      const out = num(r[5]); if (out !== undefined) metrics.out = out;
      rows.push({ model, score: test, metrics });
    }
    return checked(rows, 3);
  },
};

export default board;
