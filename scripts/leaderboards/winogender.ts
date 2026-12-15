// Winogender (arXiv:1804.09301, Table 2): gender bias in coreference resolution across Rule, Statistical,
// and Neural systems, reporting unweighted mean accuracy (%) across Female/Male and non-gotcha/gotcha buckets.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1804.09301';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'winogender',
  static: 'paper',
  url: 'https://arxiv.org/abs/1804.09301',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean coreference resolution accuracy (%) across Female/Male and gotcha/non-gotcha Winogender buckets from Table 2.',
  parts: {
    nonGotchaFemale: 'Non-gotcha Female',
    nonGotchaMale: 'Non-gotcha Male',
    gotchaFemale: 'Gotcha Female',
    gotchaMale: 'Gotcha Male',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length === 7 && t[0]?.length === 4 && t[0]?.[0] === 'System' && t[0]?.[2] === 'Female' && t[0]?.[3] === 'Male');
    if (!tbl) throw new Error('Winogender Table 2 not found');

    const bySys = new Map<string, { ngF?: number; ngM?: number; gF?: number; gM?: number }>();
    for (const r of tbl.slice(1)) {
      const sys = (r[0] ?? '').trim();
      const gotcha = (r[1] ?? '').trim().toLowerCase();
      const f = num(r[2]);
      const m = num(r[3]);
      if (!sys || f === undefined || m === undefined) continue;
      const rec = bySys.get(sys) ?? {};
      if (gotcha === 'no') { rec.ngF = f; rec.ngM = m; }
      else if (gotcha === 'yes') { rec.gF = f; rec.gM = m; }
      bySys.set(sys, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [sys, rec] of bySys) {
      if (rec.ngF === undefined || rec.ngM === undefined || rec.gF === undefined || rec.gM === undefined) continue;
      rows.push({
        model: `Winogender ${sys}`,
        score: r2((rec.ngF + rec.ngM + rec.gF + rec.gM) / 4),
        metrics: {
          nonGotchaFemale: rec.ngF,
          nonGotchaMale: rec.ngM,
          gotchaFemale: rec.gF,
          gotchaMale: rec.gM,
        },
      });
    }
    return checked(rows, 3);
  },
};

export default board;
