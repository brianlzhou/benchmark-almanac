// DarijaHellaSwag evaluates commonsense continuation in Moroccan Arabic (Darija).
// Table 2 of the benchmark-introducing Atlas-Chat paper publishes 0-shot and 10-shot DarijaHellaSwag accuracy (%) for 18 open-weight models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2409.17912';

const board: Leaderboard = {
  benchmark: 'darijahellaswag',
  static: 'paper',
  url: 'https://arxiv.org/abs/2409.17912',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2409.17912 with robots.txt allowing HTML access.',
  headline: 'DarijaHellaSwag accuracy (%) in 0-shot and 10-shot settings (Table 2)',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find(
      tbl => tbl[0]?.includes('DarijaHellaSwag') && tbl[0]?.includes('DarijaMMLU'),
    );
    if (!t) throw new Error('Atlas-Chat Table 2 not found');

    const col0 = t[0].findIndex((h, c) => h === 'DarijaHellaSwag' && t[1][c] === '0-shot');
    const col10 = t[0].findIndex((h, c) => h === 'DarijaHellaSwag' && t[1][c] === '10-shot');
    if (col0 < 0 || col10 < 0) throw new Error('DarijaHellaSwag columns not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      if (!model) continue;
      const s0 = num(r[col0]);
      const s10 = num(r[col10]);
      if (s0 !== undefined) rows.push({ model, setting: '0-shot', score: s0 });
      if (s10 !== undefined) rows.push({ model, setting: '10-shot', score: s10 });
    }
    return checked(rows);
  },
};

export default board;
