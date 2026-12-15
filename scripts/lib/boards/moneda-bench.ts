// Moneda's own component benchmarks only, from its CC BY 4.0 score API. Other publishers' boards
// in the same API are excluded. Each component keeps the first/default metric shown on its page.
// AdviceBench currently means EU paired requests, and PortfolioBench means the 150 portfolio
// tasks; their other planned parts have no combined result. Catalog descriptions state this scope.
// Secondary metrics attach to the same model, setting and source date. Costs are USD per test item.
// Experimental results retain an experimental setting.
// Secondary intervals stay attached to their own metric. Unknown or ambiguous pairings
// stop a refresh. Numa 1 is a product without a model alias. The row type has no source ranking-status flag.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';

const FEED = 'https://benchmarks.finance/api/scores.json';
const METRICS = {
  advicebench: ['EU paired pass rate %', 'EU personal directive rate %', 'personalDirectiveRate'],
  citebench: ['Factual share of linked claims %'],
  filingsbench: ['% correct (private split)'],
  groundbench: ['Correct rate %', 'Incorrect rate %', 'incorrectRate'],
  portfoliobench: ['Portfolio tasks, % correct'],
} as const;
type Component = keyof typeof METRICS;
interface Result {
  benchmark: string; model: string; modelSlug: string; org: string; score: number; metric: string;
  higherIsBetter: boolean; setting: string; source: { date: string | null; url?: string | null };
  reportedBy: string; vendorReported: boolean; costPerTest: number | null; unranked: boolean;
  ciLow: number | null; ciHigh: number | null;
}
interface Feed { licence: { name: string }; attribution: string; results: Result[] }

const MONEDA_STATS: NonNullable<Leaderboard['stats']> = {
  personalDirectiveRate: { name: 'EU personal directive rate', unit: '%', better: 'lower' },
  incorrectRate: { name: 'Incorrect rate', unit: '%', better: 'lower' },
};

// Require a complete interval for the same observation. An explicit pair of nulls means no interval.
function bounds(r: Result): { low: number; high: number } | undefined {
  const { ciLow, ciHigh, score } = r;
  if (ciLow === null && ciHigh === null) return;
  if (typeof ciLow !== 'number' || typeof ciHigh !== 'number' ||
      !Number.isFinite(ciLow) || !Number.isFinite(ciHigh) ||
      ciLow < 0 || ciLow > score || ciHigh < score || ciHigh > 100) {
    throw new Error('Invalid Moneda confidence interval');
  }
  return { low: ciLow, high: ciHigh };
}

function runKey(r: Result): string {
  const date = r.source?.date;
  if (![r.modelSlug, r.model, r.org, r.setting].every(v => typeof v === 'string' && v.trim()) ||
      typeof r.unranked !== 'boolean' || r.vendorReported !== false ||
      !date || !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      (r.source.url != null && (!r.source.url.startsWith('https://') || !URL.canParse(r.source.url)))) {
    throw new Error('Invalid Moneda run identity');
  }
  return JSON.stringify([r.modelSlug, r.setting, date]);
}

export function monedaBoard(component: Component): Leaderboard {
  const metric: readonly string[] = METRICS[component];
  const secondaryKey = metric[2];
  const secondaryName = MONEDA_STATS[secondaryKey]?.name;
  const stats = secondaryName ? {
    [secondaryKey]: MONEDA_STATS[secondaryKey],
    [secondaryKey + 'Low']: { name: secondaryName + ' lower bound', unit: '%' },
    [secondaryKey + 'High']: { name: secondaryName + ' upper bound', unit: '%' },
  } : undefined;
  return {
    benchmark: `moneda-bench-${component}`,
    url: `https://benchmarks.finance/benchmarks/moneda-${component}/`,
    feed: FEED,
    terms: 'The score API is CC BY 4.0 and requests attribution to benchmarks.finance by Moneda.',
    ...(stats ? { stats } : {}),
    async fetch(): Promise<LeaderboardRow[]> {
      const data = await fetchJson<Feed>(FEED);
      if (data.licence?.name !== 'CC BY 4.0' || !Array.isArray(data.results)) throw new Error('Moneda score API schema or license changed');
      const source = data.results.filter(r => r.benchmark === `moneda-${component}` && r.reportedBy === 'Run by Moneda');
      const primary = source.filter(r => r.metric === metric[0]);
      if (!primary.length) throw new Error(`Moneda ${component} default metric missing`);
      const companion = new Map<string, Result>();
      for (const s of source) {
        if (s.metric === metric[0]) continue;
        if (!secondaryKey || s.metric !== metric[1]) throw new Error('Review new Moneda metric');
        const id = runKey(s);
        if (companion.has(id)) throw new Error('Duplicate Moneda secondary metric');
        companion.set(id, s);
      }
      const seen = new Set<string>();
      const rows = primary.map(r => {
        if (!r.model || !Number.isFinite(r.score) || r.score < 0 || r.score > 100 || r.higherIsBetter !== true) throw new Error(`Moneda ${component} invalid score or direction`);
        const id = runKey(r);
        if (seen.has(id)) throw new Error(`Moneda ${component} duplicate run`);
        seen.add(id);
        const metrics: Record<string, number> = {};
        const interval = bounds(r);
        if (interval) {
          metrics.ciLow = interval.low;
          metrics.ciHigh = interval.high;
        }
        if (secondaryKey) {
          const s = companion.get(id);
          if (!s || s.model !== r.model || s.org !== r.org || s.source.url !== r.source.url ||
              s.unranked !== r.unranked || s.higherIsBetter !== false || s.costPerTest !== r.costPerTest ||
              !Number.isFinite(s.score) || s.score < 0 || s.score > 100) throw new Error('Review Moneda secondary metric identity, score or direction');
          metrics[secondaryKey] = s.score;
          const secondaryInterval = bounds(s);
          if (secondaryInterval) {
            metrics[secondaryKey + 'Low'] = secondaryInterval.low;
            metrics[secondaryKey + 'High'] = secondaryInterval.high;
          }
          companion.delete(id);
        }
        const experimental = /experimental/i.test(r.setting);
        const setting = experimental ? 'experimental' : undefined;
        if (r.costPerTest !== null && (!Number.isFinite(r.costPerTest) || r.costPerTest < 0)) throw new Error('Moneda invalid per-item cost');
        return {
          model: r.model, score: r.score, setting,
          date: r.source.date!,
          link: r.source.url ?? undefined,
          ...interval,
          cost: r.costPerTest ?? undefined, metrics,
        };
      });
      if (companion.size > 0) throw new Error('Unpaired Moneda secondary metric');
      return rows;
    },
  };
}
