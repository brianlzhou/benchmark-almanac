// BG3 bench (Bogdan Truta): Baldur's Gate 3 agent suite pass rate from benchmark.bogdantruta.com/api/leaderboard/bench-v0.11.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardModelSnapshot } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://benchmark.bogdantruta.com/';
const FEED = 'https://benchmark.bogdantruta.com/api/leaderboard/bench-v0.11';

interface Bg3RankModel {
  client?: string;
  model: string;
  ranked?: boolean;
  suite_score: number;
  suite_score_ci?: [number, number];
  runs_wilson50?: { k?: number; n?: number };
}

interface Bg3ModelMeta {
  slug: string;
  name: string;
  client?: string;
}

interface Bg3Feed {
  suite: string;
  models?: Bg3ModelMeta[];
  ranking?: { condition?: string; scenarios?: string[]; models: Bg3RankModel[] }[];
  verified?: {
    suite: string;
    runs?: { release?: { played_at?: string } | null }[];
    model: string;
    client: string;
    condition: string;
    scenario: string;
    listed?: boolean;
    cost_usd?: Partial<Record<'billed' | 'notional', { n?: number; median_per_run?: number }>>;
  }[];
}

// The API separates verified pass/fail scenarios from gold maximization, additional and community runs.
// A median for a single scenario is never a suite cost. Keep the two price bases separate.
const scenarios = [
  ['act1_level_3', 'level3', 'Whole party level 3'],
  ['crash_site_grove', 'grove', 'Crash site to Emerald Grove'],
  ['fight_act1_windmill', 'windmill', 'Windmill goblins'],
  ['fight_act2_balthazar', 'balthazar', 'Balthazar'],
  ['fight_act2_moonrise_assault', 'moonrise', 'Moonrise Towers'],
] as const;
const bases = [['billed', 'Billed'], ['notional', 'Notional']] as const;
const board: Leaderboard = {
  benchmark: 'bg3-bench',
  url: URL,
  feed: FEED,
  terms: 'Bogdan Truta publishes this public BG3 bench read API under /api/leaderboard/, which is permitted by robots.txt. The repository license and site terms apply.',
  headline: 'Verified pass rate across the five pass-fail scenarios in the bench-v0.11 rules suite.',

  stats: Object.fromEntries(scenarios.flatMap(([, key, name]) => bases.flatMap(([, basis]) => [
    [key + basis + 'Usd', { name: name + ' (' + basis.toLowerCase() + ' median per run)', unit: 'usd', better: 'lower' }],
    [key + basis + 'Runs', { name: name + ' (' + basis.toLowerCase() + ' runs)', unit: 'count' }],
  ]))),
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Bg3Feed>(FEED);
    if (data.suite !== 'bench-v0.11') throw new Error('Unexpected BG3 suite');
    const nameBySlug = new Map<string, string>();
    for (const m of data.models ?? []) {
      if (m.slug && m.name) nameBySlug.set(m.slug, m.name);
    }

    const rankingBlock = data.ranking?.find((r) => r.condition === 'rules');
    if (!rankingBlock?.models?.length) throw new Error('BG3 rules ranking missing');
    const rows: LeaderboardRow[] = [];
    for (const r of rankingBlock.models) {
      if (!r.ranked || !r.model || typeof r.suite_score !== 'number' || !Number.isFinite(r.suite_score)) continue;
      const displayName = nameBySlug.get(r.model) ?? r.model;
      const ci = Array.isArray(r.suite_score_ci) && r.suite_score_ci.length === 2 ? r.suite_score_ci : undefined;
      const low = ci && Number.isFinite(ci[0]) ? ci[0] * 100 : undefined;
      const high = ci && Number.isFinite(ci[1]) ? ci[1] * 100 : undefined;

      const metrics: Record<string, number> = {};
      const runDays: string[] = [];
      for (const [id, key] of scenarios) {
        if (!r.client || !rankingBlock.scenarios?.includes(id)) continue;
        const cells = (data.verified ?? []).filter(c => c.suite === data.suite &&
          c.model === r.model && c.client === r.client &&
          c.condition === rankingBlock.condition && c.scenario === id && c.listed === true);
        if (cells.length > 1) throw new Error('Duplicate verified BG3 cost cell: ' + r.model + ' ' + id);
        for (const run of cells[0]?.runs ?? []) {
          const played = run.release?.played_at;
          if (typeof played === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(played) &&
              Number.isFinite(Date.parse(played)) && new Date(played).toISOString().startsWith(played.slice(0, 10))) {
            runDays.push(played.slice(0, 10));
          }
        }
        for (const [kind, basis] of bases) {
          const price = cells[0]?.cost_usd?.[kind];
          if (typeof price?.n !== 'number' || !Number.isSafeInteger(price.n) || price.n <= 0 ||
              typeof price.median_per_run !== 'number' || !Number.isFinite(price.median_per_run) || price.median_per_run < 0) continue;
          metrics[key + basis + 'Usd'] = price.median_per_run;
          metrics[key + basis + 'Runs'] = price.n;
        }
      }
      rows.push({
        model: guardModelSnapshot(displayName),
        harness: r.client?.trim() || undefined,
        ...(Object.keys(metrics).length ? { metrics } : {}),
        score: r.suite_score * 100,
        verified: true,
        // Use the last game only when every counted run has a play date. generated_at dates the file.
        date: runDays.length && runDays.length === r.runs_wilson50?.n ? runDays.sort().at(-1) : undefined,
        ...(typeof r.runs_wilson50?.n === 'number' && r.runs_wilson50.n > 0 ? { trials: Math.round(r.runs_wilson50.n) } : {}),
        ...(low !== undefined && high !== undefined && low < high ? { low, high } : {}),
      });
    }
    return rows;
  },
};

export default board;
