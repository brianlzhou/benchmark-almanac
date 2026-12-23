// OpenPhysics-Bench (OpenRSI Foundation): 50 open research physics problems scored 0 to 100.
// Reads the live aggregated model summary from data/site.json (full 50-task completed evaluations).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://openrsi.foundation/openrsi-physics/#leaderboard';
const FEED = 'https://openrsi.foundation/openrsi-physics/data/site.json';

interface OpenPhysicsModel {
  name?: string;
  harness?: string;
  effort?: string;
  status?: string;
  full_tasks_done?: number;
  mean_full?: number;
  full_runs?: number;
  running_runs?: number;
  mean_lite?: number;
  ci_full?: [number, number];
  cost_per_task?: number;
  finished_date?: string;
  n_L2?: number;
  n_L3?: number;
  n_L4?: number;
  domain_means?: Record<string, { mean?: number }>;
}

const DOMAIN_KEYS: [string, string, string][] = [
  ['Quantum information & codes', 'quantum', 'Quantum information and codes'],
  ['Condensed matter & statistical physics', 'condensed', 'Condensed matter and statistical physics'],
  ['Packings, foams & spherical geometry', 'geometry', 'Packings, foams and spherical geometry'],
  ['Classical dynamics & mathematical physics', 'classical', 'Classical dynamics and mathematical physics'],
  ['Fluids, plasmas & gravitation', 'fluids', 'Fluids, plasmas and gravitation'],
  ['Atomic, optical & field theory', 'atomic', 'Atomic, optical and field theory'],
  ['Mathematical physics (Lean 4)', 'lean4', 'Mathematical physics (Lean 4)'],
];

const board: Leaderboard = {
  benchmark: 'openphysics-bench',
  url: PAGE,
  feed: FEED,
  terms: 'Public benchmark leaderboard published by OpenRSI Foundation; robots.txt allows /.',
  harnesses: 'system',
  parts: {
    lite: { name: 'Lite (20 problems)', group: 'Split', unit: 'score' },
    ...Object.fromEntries(DOMAIN_KEYS.map(([, k, name]) => [k, { name, group: 'Domain', unit: 'score' as const }])),
  },
  stats: {
    fullRuns: { name: 'Full runs', unit: 'count' },
    runningRuns: { name: 'Runs in progress', unit: 'count' },
    nL2: { name: 'Level 2 milestones', unit: 'count', better: 'higher' },
    nL3: { name: 'Level 3 milestones', unit: 'count', better: 'higher' },
    nL4: { name: 'Level 4 milestones', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ n_full?: number; models?: OpenPhysicsModel[] }>(FEED);
    const nFull = data.n_full ?? 50;
    const list = data.models ?? [];
    if (!list.length) throw new Error('OpenPhysics-Bench site.json has no models');
    const rows: LeaderboardRow[] = [];
    for (const m of list) {
      if (m.status !== 'complete' || (m.full_tasks_done ?? 0) < nFull) continue;
      const rawModel = m.name?.trim();
      const score = m.mean_full;
      if (!rawModel || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const date = m.finished_date && /^\d{4}-\d{2}-\d{2}$/.test(m.finished_date) ? m.finished_date : undefined;
      const metrics: Record<string, number> = {};
      if (typeof m.full_runs === 'number' && Number.isInteger(m.full_runs)) metrics.fullRuns = m.full_runs;
      if (typeof m.running_runs === 'number' && Number.isInteger(m.running_runs)) metrics.runningRuns = m.running_runs;
      if (typeof m.mean_lite === 'number' && Number.isFinite(m.mean_lite)) metrics.lite = m.mean_lite;
      if (typeof m.n_L2 === 'number' && Number.isFinite(m.n_L2)) metrics.nL2 = m.n_L2;
      if (typeof m.n_L3 === 'number' && Number.isFinite(m.n_L3)) metrics.nL3 = m.n_L3;
      if (typeof m.n_L4 === 'number' && Number.isFinite(m.n_L4)) metrics.nL4 = m.n_L4;
      // A renamed domain used to silently remove the entire Lean 4 column.
      for (const [src, k] of DOMAIN_KEYS) {
        const v = m.domain_means?.[src]?.mean;
        if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('OpenPhysics-Bench missing domain: ' + src);
        metrics[k] = v;
      }
      const low = Array.isArray(m.ci_full) && typeof m.ci_full[0] === 'number' ? m.ci_full[0] : undefined;
      const high = Array.isArray(m.ci_full) && typeof m.ci_full[1] === 'number' ? m.ci_full[1] : undefined;
      rows.push({
        model: guardAmbiguousModel(rawModel, date),
        score,
        ...(m.harness ? { harness: m.harness } : {}),
        ...(m.effort ? { setting: m.effort } : {}),
        ...(date ? { date } : {}),
        ...(low !== undefined && high !== undefined ? { low, high } : {}),
        ...(typeof m.cost_per_task === 'number' && m.cost_per_task > 0 ? { cost: m.cost_per_task } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`OpenPhysics-Bench has only ${rows.length} complete rows`);
    return rows;
  },
};

export default board;
