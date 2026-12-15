// DarijaMMLU adapts academic multiple-choice questions into Moroccan Arabic (Darija).
// Table 2 of the benchmark-introducing Atlas-Chat paper publishes 0-shot and 3-shot DarijaMMLU accuracy (%) for 18 open-weight models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2409.17912';

const board: Leaderboard = {
  benchmark: 'darijammlu',
  static: 'paper',
  url: 'https://arxiv.org/abs/2409.17912',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2409.17912 with robots.txt allowing HTML access.',
  headline: 'DarijaMMLU accuracy (%) in 0-shot and 3-shot settings (Table 2)',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find(
      tbl => tbl[0]?.includes('DarijaMMLU') && tbl[0]?.includes('DarijaHellaSwag'),
    );
    if (!t) throw new Error('Atlas-Chat Table 2 not found');

    const col0 = t[0].findIndex((h, c) => h === 'DarijaMMLU' && t[1][c] === '0-shot');
    const col3 = t[0].findIndex((h, c) => h === 'DarijaMMLU' && t[1][c] === '3-shot');
    if (col0 < 0 || col3 < 0) throw new Error('DarijaMMLU columns not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      if (!model) continue;
      const s0 = num(r[col0]);
      const s3 = num(r[col3]);
      if (s0 !== undefined) rows.push({ model, setting: '0-shot', score: s0 });
      if (s3 !== undefined) rows.push({ model, setting: '3-shot', score: s3 });
    }
    return checked(rows);
  },
};

export default board;
