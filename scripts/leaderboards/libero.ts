// LIBERO evaluates lifelong robot manipulation learning across four 10-task suites (LIBERO-Long, LIBERO-Spatial, LIBERO-Object, and LIBERO-Goal).
// Reads Table 8 from the LIBERO arXiv HTML paper, reporting unweighted mean AUC success rate (%) across all four suites for each algorithm and policy architecture.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2306.03310';
const meanVal = (s: string | undefined) => num((s ?? '').split(/\\pm|±/)[0]);
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'libero',
  url: 'https://arxiv.org/abs/2306.03310',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean AUC success rate (%) across LIBERO-Long, LIBERO-Spatial, LIBERO-Object, and LIBERO-Goal from Table 8.',
  parts: {
    liberoLong: 'LIBERO-Long',
    liberoSpatial: 'LIBERO-Spatial',
    liberoObject: 'LIBERO-Object',
    liberoGoal: 'LIBERO-Goal',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Algo.' && t[0]?.[1] === 'Policy Arch.' && t.some((r) => r.includes('LIBERO-Long')) && t.some((r) => r.includes('LIBERO-Goal')),
    );
    if (!table) throw new Error('LIBERO Table 8 missing');
    const splitIdx = table.findIndex((r, idx) => idx > 2 && r.includes('LIBERO-Object'));
    if (splitIdx < 0) throw new Error('LIBERO Table 8 lower half missing');
    const byModel = new Map<string, { long?: number; spatial?: number; object?: number; goal?: number }>();
    for (const r of table.slice(2, splitIdx)) {
      const algo = (r[0] ?? '').trim();
      const arch = (r[1] ?? '').trim();
      if (!algo || !arch) continue;
      const model = `${algo} (${arch})`;
      const long = meanVal(r[4]);
      const spatial = meanVal(r[7]);
      byModel.set(model, { ...(long !== undefined ? { long: r2(long * 100) } : {}), ...(spatial !== undefined ? { spatial: r2(spatial * 100) } : {}) });
    }
    for (const r of table.slice(splitIdx + 1)) {
      const algo = (r[0] ?? '').trim();
      const arch = (r[1] ?? '').trim();
      if (!algo || !arch) continue;
      const model = `${algo} (${arch})`;
      const rec = byModel.get(model);
      if (!rec) continue;
      const obj = meanVal(r[4]);
      const goal = meanVal(r[7]);
      if (obj !== undefined) rec.object = r2(obj * 100);
      if (goal !== undefined) rec.goal = r2(goal * 100);
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (rec.long === undefined || rec.spatial === undefined || rec.object === undefined || rec.goal === undefined) continue;
      rows.push({
        model,
        score: r2((rec.long + rec.spatial + rec.object + rec.goal) / 4),
        metrics: {
          liberoLong: rec.long,
          liberoSpatial: rec.spatial,
          liberoObject: rec.object,
          liberoGoal: rec.goal,
        },
      });
    }
    return checked(rows, 15);
  },
};

export default board;
