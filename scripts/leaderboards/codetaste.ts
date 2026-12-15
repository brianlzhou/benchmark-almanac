// CodeTaste: official leaderboard JSON at codetaste.logicstar.ai/static/data/leaderboard_metrics.json.
// Headline score is alignment (A, %) across the four evaluation modes (Instructed, Open direct, Open plan, Open multiplan).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://codetaste.logicstar.ai';
const FEED = 'https://codetaste.logicstar.ai/static/data/leaderboard_metrics.json';

interface MetricVal {
  value?: number;
  ci95?: [number, number];
}
interface TasteRow {
  model: string;
  alignment?: MetricVal;
  pass?: MetricVal;
  ifr?: MetricVal;
  precision?: MetricVal;
}
interface TasteFeed {
  views?: Record<string, { label?: string; rows?: TasteRow[] }>;
}

const board: Leaderboard = {
  benchmark: 'codetaste',
  url: URL,
  feed: FEED,
  headline: 'Instructed-mode alignment score (A, %), with Open direct, Open plan, and Open multiplan alignment scores reported in stats.',
  terms: 'Public leaderboard JSON published by LogicStar AI on codetaste.logicstar.ai (robots.txt not present, no restrictions). Retain attribution and follow upstream terms.',
  stats: {
    pass: { name: 'Test pass rate', unit: '%', better: 'higher' },
    ifr: { name: 'Instruction following rate', unit: '%', better: 'higher' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    openDirect: { name: 'Open direct alignment', unit: '%', better: 'higher' },
    openPlan: { name: 'Open plan alignment', unit: '%', better: 'higher' },
    openMultiplan: { name: 'Open multiplan alignment (oracle)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<TasteFeed>(FEED);
    const views = data.views ?? {};
    const byModel = (viewKey: string) =>
      new Map((views[viewKey]?.rows ?? []).map((r) => [r.model?.trim(), r.alignment?.value]));
    const openDirectMap = byModel('open_direct');
    const openPlanMap = byModel('open_plan');
    const openMultiMap = byModel('open_multiplan');

    const rows: LeaderboardRow[] = [];
    for (const r of views.instructed?.rows ?? []) {
      const rawModel = r.model?.trim();
      const align = r.alignment?.value;
      if (!rawModel || typeof align !== 'number') continue;
      if (/^(?:Base Commit|Golden Patch)$/i.test(rawModel)) continue;
      const metrics: Record<string, number> = {};
      if (typeof r.pass?.value === 'number') metrics.pass = r.pass.value;
      if (typeof r.ifr?.value === 'number') metrics.ifr = r.ifr.value;
      if (typeof r.precision?.value === 'number') metrics.precision = r.precision.value;
      const od = openDirectMap.get(rawModel);
      const op = openPlanMap.get(rawModel);
      const om = openMultiMap.get(rawModel);
      if (typeof od === 'number') metrics.openDirect = od;
      if (typeof op === 'number') metrics.openPlan = op;
      if (typeof om === 'number') metrics.openMultiplan = om;
      const ci = r.alignment?.ci95;
      rows.push({
        model: guardSnapshot(rawModel),
        score: align,
        ...(Array.isArray(ci) && typeof ci[0] === 'number' && typeof ci[1] === 'number' ? { low: ci[0], high: ci[1] } : {}),
        metrics,
      });
    }
    if (!rows.length) throw new Error('CodeTaste: no valid rows');
    return rows;
  },
};

export default board;
