// ORGWorld (SecondAct): simulated company workday benchmark across 56 environments.
// Parses window.ORG_RESULTS JSON from assets/data/results.js without executing JavaScript.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://orgworld.2act.ai/#results';
const FEED = 'https://orgworld.2act.ai/assets/data/results.js';

interface OrgEntry {
  model?: string;
  both?: { pct?: number; assert?: number };
  A?: { pct?: number };
  B?: { pct?: number };
  cost_per_env?: number;
  effort?: string;
  open?: boolean;
  viol?: { rate?: number };
}

const board: Leaderboard = {
  benchmark: 'orgworld',
  url: PAGE,
  feed: FEED,
  terms: 'Public benchmark results published by SecondAct on orgworld.2act.ai.',
  parts: {
    trackA: { name: 'Track A', group: 'Track', unit: '%' },
    trackB: { name: 'Track B', group: 'Track', unit: '%' },
  },
  stats: {
    assertRate: { name: 'Assertion pass rate', unit: '%', better: 'higher' },
    violRate: { name: 'Violation rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const data = jsonAfter<{ main?: OrgEntry[] }>(js, 'window.ORG_RESULTS=');
    const list = data.main ?? [];
    if (!list.length) throw new Error('ORGWorld results.js main array empty');
    const rows: LeaderboardRow[] = [];
    for (const r of list) {
      const rawModel = r.model?.trim();
      const score = r.both?.pct;
      if (!rawModel || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      if (typeof r.A?.pct === 'number' && Number.isFinite(r.A.pct)) metrics.trackA = r.A.pct;
      if (typeof r.B?.pct === 'number' && Number.isFinite(r.B.pct)) metrics.trackB = r.B.pct;
      if (typeof r.both?.assert === 'number' && Number.isFinite(r.both.assert)) metrics.assertRate = r.both.assert;
      if (typeof r.viol?.rate === 'number' && Number.isFinite(r.viol.rate)) metrics.violRate = r.viol.rate;
      const setting = r.effort && !/^default$/i.test(r.effort) ? r.effort : undefined;
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        ...(setting ? { setting } : {}),
        ...(typeof r.open === 'boolean' ? { open: r.open } : {}),
        ...(typeof r.cost_per_env === 'number' && r.cost_per_env > 0 ? { cost: r.cost_per_env } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`ORGWorld has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
