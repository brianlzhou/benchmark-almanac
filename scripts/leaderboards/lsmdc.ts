// LSMDC Fill-in-the-Blank evaluates video-language models on predicting missing words in movie audio descriptions from video clips.
// Reads Table 2 from the Movie Fill-in-the-Blank arXiv HTML paper, reporting Test accuracy (%) with Validation accuracy in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1611.07810';

const board: Leaderboard = {
  benchmark: 'lsmdc',
  url: 'https://arxiv.org/abs/1611.07810',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Fill-in-the-blank Test split accuracy (%) on LSMDC from Table 2, with Validation accuracy in stats.',
  stats: {
    validation: { name: 'Validation accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.includes('Validation') && t[0]?.includes('Test'),
    );
    if (!table) throw new Error('LSMDC Table 2 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').replace(/\s*\[\s*\d+\s*\]/g, '').replace(/\s+/g, ' ').trim();
      if (!model || /^Human\b/i.test(model)) continue;
      const test = num(r[2]);
      if (test === undefined) continue;
      const metrics: Record<string, number> = {};
      const val = num(r[1]);
      if (val !== undefined) metrics.validation = val;
      rows.push({ model, score: test, metrics });
    }
    return checked(rows, 9);
  },
};

export default board;
