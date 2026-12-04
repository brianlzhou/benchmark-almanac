// EmbodiVerse (MirroS, arXiv:2612.04362): open-world physical intelligence benchmark across 1,000 tasks and 143
// embodiments. The official site publishes live JS data files for EmbodiVerse-100 (window.EMBODIVERSE_100_RESULTS),
// EmbodiVerse-500 (window.EMBODIVERSE_500_RESULTS) and EmbodiVerse-Disruptions (window.EMBODIVERSE_DISRUPTIONS_RESULTS).
// JSON payloads are parsed directly, never executed. Note: the live leaderboard-100.js currently tracks 9 models
// (paper Section 4.1 also reports GPT-6.2 Astra at 47.0%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const SITE = 'https://embodiverse.github.io';
const FEED_100 = `${SITE}/assets/data/leaderboard-100.js`;
const FEED_500 = `${SITE}/assets/data/leaderboard-500.js`;
const FEED_DISRUPT = `${SITE}/assets/data/leaderboard-disruptions.js`;

interface Baseline {
  name: string;
  harness?: string;
  effort?: string;
}
interface ResourceStat {
  system: string;
  simulationTime?: number;
  apiCost?: number;
}
interface Leaderboard100 {
  baselines: Record<string, Baseline>;
  successRates: Record<string, number>;
  resourceStats?: ResourceStat[];
}
interface Leaderboard500 {
  successRates?: Record<string, number>;
}
interface LeaderboardDisruptions {
  successRates?: Record<string, number>;
  conditionRates?: Record<string, Record<string, number>>;
}

function parseWindowJson<T>(js: string, varName: string): T {
  const idx = js.indexOf(varName);
  if (idx < 0) throw new Error(`EmbodiVerse feed missing ${varName}`);
  const start = js.indexOf('{', idx);
  const end = js.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error(`EmbodiVerse feed malformed ${varName}`);
  return JSON.parse(js.slice(start, end + 1)) as T;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'embodiverse',
  url: `${SITE}/leaderboard-100.html`,
  feed: `${FEED_100} (window.EMBODIVERSE_100_RESULTS)`,
  terms: 'Static GitHub Pages site of the EmbodiVerse project, which has no robots.txt; reads public JSON payloads embedded in assets/data/leaderboard-*.js.',
  aliases: {
    'Claude 5.2 Fable': 'claude-fable-5-2',
  },
  parts: {
    embodiVerse500: { name: 'EmbodiVerse-500', group: 'Suite' },
    disruptions: { name: 'EmbodiVerse-Disruptions', group: 'Suite' },
    disruptionsSingle: { name: 'Single disruptions', group: 'Disruptions' },
    disruptionsCombined: { name: 'Combined disruptions', group: 'Disruptions' },
  },
  stats: {
    simulationTime: { name: 'Mean simulation time', unit: 'seconds', better: 'lower' },
  },
  chart: {
    title: 'Success rate versus API cost',
    x: { key: 'cost', label: 'Mean API cost per episode', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'EmbodiVerse-100 success rate', unit: '%', better: 'higher' },
    note: 'EmbodiVerse-100 nominal success rate against mean API cost per episode.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [js100, js500, jsDis] = await Promise.all([
      fetchText(FEED_100),
      fetchText(FEED_500).catch(() => ''),
      fetchText(FEED_DISRUPT).catch(() => ''),
    ]);

    const d100 = parseWindowJson<Leaderboard100>(js100, 'EMBODIVERSE_100_RESULTS');
    const d500 = js500 ? parseWindowJson<Leaderboard500>(js500, 'EMBODIVERSE_500_RESULTS') : null;
    const dDis = jsDis ? parseWindowJson<LeaderboardDisruptions>(jsDis, 'EMBODIVERSE_DISRUPTIONS_RESULTS') : null;

    const statsBySys = new Map<string, ResourceStat>();
    for (const s of d100.resourceStats ?? []) statsBySys.set(s.system, s);

    const rows: LeaderboardRow[] = [];
    for (const [sys, base] of Object.entries(d100.baselines ?? {})) {
      const score = d100.successRates?.[sys];
      if (!base?.name || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const res = statsBySys.get(sys);
      const metrics: Record<string, number> = {};
      if (typeof res?.simulationTime === 'number' && Number.isFinite(res.simulationTime)) {
        metrics.simulationTime = r2(res.simulationTime);
      }
      const s500 = d500?.successRates?.[sys];
      if (typeof s500 === 'number' && Number.isFinite(s500)) metrics.embodiVerse500 = s500;
      const sDis = dDis?.successRates?.[sys];
      if (typeof sDis === 'number' && Number.isFinite(sDis)) metrics.disruptions = sDis;
      const sSingle = dDis?.conditionRates?.S?.[sys];
      if (typeof sSingle === 'number' && Number.isFinite(sSingle)) metrics.disruptionsSingle = sSingle;
      const sComb = dDis?.conditionRates?.C?.[sys];
      if (typeof sComb === 'number' && Number.isFinite(sComb)) metrics.disruptionsCombined = sComb;

      rows.push({
        model: base.name,
        harness: base.harness || undefined,
        setting: base.effort ? `${base.effort} effort` : undefined,
        score,
        cost: typeof res?.apiCost === 'number' && Number.isFinite(res.apiCost) ? r2(res.apiCost) : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    if (rows.length < 8) throw new Error(`EmbodiVerse leaderboard returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
