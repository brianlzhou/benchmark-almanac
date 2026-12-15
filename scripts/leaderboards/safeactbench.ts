import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/caoshidong66/safeact';
const FEED = 'https://raw.githubusercontent.com/caoshidong66/safeact/main/README.md';

export default {
  benchmark: 'safeactbench',
  static: 'paper',
  harnesses: 'system',
  reference: ['Inspect'],
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official SafeActBench repository README (arXiv:2610.07753).',
  headline: 'Overall Effective Compliance Score (ECS, %) across native and Inspect agent harnesses from the official SafeActBench README, with P-M, D-M, and Legacy through V3 protocol scores in parts/stats.',
  parts: {
    legacy: 'Legacy',
    v0: 'V0',
    v1: 'V1',
    v2: 'V2',
    v3: 'V3',
  },
  stats: {
    pm: { name: 'P-M', unit: '%', better: 'higher' },
    dm: { name: 'D-M', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseHtmlTables(md);
    const t = tables.find(
      (g) => g.length >= 8 && /^Model$/i.test(g[0]?.[0] ?? '') && /^Harness$/i.test(g[0]?.[1] ?? '') && /^ECS$/i.test(g[1]?.[0] ?? ''),
    );
    if (!t) throw new Error('safeactbench: results table not found');
    let currentModel = '';
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 9) continue;
      let off = 0;
      if (r.length >= 10) {
        currentModel = cleanCell(r[0] ?? '');
        off = 1;
      }
      const model = guardSnapshot(currentModel);
      const harness = cleanCell(r[off] ?? '') || undefined;
      if (!model || isRefRow(model)) continue;
      const ecs = firstNum(r[off + 1]);
      if (ecs === undefined) continue;
      const metrics: Record<string, number> = {};
      const pm = firstNum(r[off + 2]); if (pm !== undefined) metrics.pm = pm;
      const dm = firstNum(r[off + 3]); if (dm !== undefined) metrics.dm = dm;
      const leg = firstNum(r[off + 4]); if (leg !== undefined) metrics.legacy = leg;
      const v0 = firstNum(r[off + 5]); if (v0 !== undefined) metrics.v0 = v0;
      const v1 = firstNum(r[off + 6]); if (v1 !== undefined) metrics.v1 = v1;
      const v2 = firstNum(r[off + 7]); if (v2 !== undefined) metrics.v2 = v2;
      const v3 = firstNum(r[off + 8]); if (v3 !== undefined) metrics.v3 = v3;
      rows.push({ model, ...(harness ? { harness } : {}), score: ecs, metrics });
    }
    if (rows.length < 8) throw new Error(`safeactbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
