import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2509.02544';

export default {
  benchmark: 'ui-tars-15-games-bytedance',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 2 of arXiv:2509.02544 (ByteDance Seed UI-TARS-2, 2025).',
  headline: 'Mean human-normalized score (Human = 100) across the 15 Games Collection from Table 2 of the UI-TARS-2 report (arXiv:2509.02544).',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g[0]?.[0] === 'Game' && g.some((r) => /Mean Normalized Score/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('ui-tars-15-games-bytedance: Table 2 not found');
    const hdr = t[0];
    const row = t.find((r) => /Mean Normalized Score/i.test(r[0] ?? ''))!;
    const rows: LeaderboardRow[] = [];
    for (let c = 1; c < hdr.length; c++) {
      const model = (hdr[c] ?? '').trim();
      if (!model || /^Human$/i.test(model)) continue;
      const score = num(row[c]);
      if (score !== undefined) rows.push({ model, score });
    }
    if (rows.length !== 4) throw new Error(`ui-tars-15-games-bytedance: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
