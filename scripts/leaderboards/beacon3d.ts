import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/beacon-3d/beacon-3d';
const FEED = 'https://raw.githubusercontent.com/beacon-3d/beacon-3d/main/README.md';

export default {
  benchmark: 'beacon3d',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static paper results table in the official Beacon3D GitHub repository README (Huang et al., CVPR 2025).',
  headline: 'ScanNet QA case-level overall accuracy (%) from the official Beacon3D repository leaderboard, with attribute splits in parts and object-centric accuracy in stats.',
  parts: {
    classAcc: 'Class',
    appearance: 'Appearance',
    geometry: 'Geometry',
    spatial: 'Spatial',
    existence: 'Existence',
  },
  stats: {
    objOverall: { name: 'Overall object-centric accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find(
      (t) =>
        t[0]?.[0] === 'Model' &&
        /Exi\./i.test(t[0]?.[5] ?? '') &&
        /Overall \(Case\)/i.test(t[0]?.[6] ?? '') &&
        t.some((r) => /LLaVA-3D/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('beacon3d: ScanNet QA table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[6]);
      if (!raw || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const c1 = num(r[1]); if (c1 !== undefined) metrics.classAcc = c1;
      const c2 = num(r[2]); if (c2 !== undefined) metrics.appearance = c2;
      const c3 = num(r[3]); if (c3 !== undefined) metrics.geometry = c3;
      const c4 = num(r[4]); if (c4 !== undefined) metrics.spatial = c4;
      const c5 = num(r[5]); if (c5 !== undefined) metrics.existence = c5;
      const obj = num(r[7]); if (obj !== undefined) metrics.objOverall = obj;
      rows.push({ model: guardUndated(raw), score, metrics });
    }
    if (rows.length < 8) throw new Error(`beacon3d: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
