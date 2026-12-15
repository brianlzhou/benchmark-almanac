// LAMBADA evaluates broad-context language modeling by requiring prediction of the final word of narrative passages.
// Reads Table 1 from the LAMBADA arXiv HTML paper, reporting LAMBADA split accuracy (%) with perplexity in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1606.06031';

const board: Leaderboard = {
  benchmark: 'lambada',
  url: 'https://arxiv.org/abs/1606.06031',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Next-word prediction accuracy (%) on the LAMBADA split from Table 1, with perplexity in stats.',
  stats: {
    ppl: { name: 'Perplexity', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.[0] === 'Data' && t[0]?.includes('Method') && t[0]?.includes('Acc.'));
    if (!table) throw new Error('LAMBADA Table 1 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (/^Control$/i.test((r[0] ?? '').trim())) break;
      const model = (r[1] ?? '').trim();
      if (!model || /^(?:baselines|models|Random)/i.test(model)) continue;
      const acc = num(r[2]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const ppl = num(r[3]);
      if (ppl !== undefined) metrics.ppl = ppl;
      rows.push({ model, score: acc, metrics });
    }
    return checked(rows, 7);
  },
};

export default board;
