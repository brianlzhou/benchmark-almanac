// QVal's Benchmark tab reports a within-state correlation for each environment.
// Select each backbone in turn. The site can also rank incomplete methods. Those
// means cover different environments, so keep only the complete text runs here.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const url = 'https://q-val.com/';
const feed = url + 'shared/data.json';
const environments = { terminal: 'TerminalBench', apps: 'OpenApps', alf: 'ALFWorld', lake: 'FrozenLake' };
const cells = Object.entries(environments);
const counts = ['num_points', 'num_valid', 'num_skipped', 'num_partial'] as const;
type Coverage = { kind: string } & Record<(typeof counts)[number], number>;
type Run = {
  environment: string;
  model: string;
  method: string;
  family: string;
  signal: string;
  modality: string;
  metric_type: string;
  coverage: Coverage | null;
};
type Score = Run & { spearman: number; spearman_std: number | null };
type Regret = Run & { regret: number; regret_std: number };
type Dataset = {
  meta: {
    metric: string;
    environments: string[];
    methods: { name: string; family: string }[];
    models: string[];
    backbones: string[];
    counts: Record<string, number>;
  };
  records: Score[];
  coverage_records: Run[];
  regret_records: Regret[];
};

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('QVal: ' + why);
}
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  meanRho: { name: 'Four-environment mean ρ · full precision', unit: 'score', better: 'higher' },
};
for (const [key, name] of cells) {
  parts[key] = { name, unit: 'score', better: 'higher', group: 'Text · state-local Q' };
  const label = name + ' · ';
  stats[key + 'Std'] = { name: label + 'ρ standard deviation', unit: 'score' };
  stats[key + 'Regret'] = { name: label + 'regret', unit: 'score', better: 'lower' };
  stats[key + 'RegretStd'] = { name: label + 'regret standard deviation', unit: 'score' };
  stats[key + 'Points'] = { name: label + 'points assessed', unit: 'count' };
  stats[key + 'Valid'] = { name: label + 'valid points', unit: 'count' };
  stats[key + 'Skipped'] = { name: label + 'skipped points', unit: 'count' };
  stats[key + 'Partial'] = { name: label + 'partial points', unit: 'count' };
  if (key !== 'terminal') {
    stats[key + 'ImageQ'] = { name: label + 'image Q · global ρ', unit: 'score', better: 'higher' };
    stats[key + 'TextV'] = { name: label + 'text V · global ρ', unit: 'score', better: 'higher' };
  }
}

const id = (r: Run) => JSON.stringify([r.environment, r.method, r.model, r.signal, r.metric_type, r.modality]);
const exact = (a: Coverage, b: Coverage | null) => b?.kind === 'exact' && counts.every((k) => a[k] === b[k]);
const rho = (v: number) => Number.isFinite(v) && Math.abs(v) <= 1;
const nonnegative = (v: number | null) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

const board: Leaderboard = {
  benchmark: 'qval',
  url: url + '#results',
  feed,
  terms: 'The QVal authors publish the aggregate results as public JSON for the leaderboard on their project site.',
  headline: 'Mean within-state Spearman correlation with reference Q-values across TerminalBench, OpenApps, ALFWorld and FrozenLake. Each entry uses one backbone and one method on text, with all four environments present. Valid state counts vary. Global correlations measure separate experiments and do not enter the mean.',
  parts,
  stats,
  exactMetrics: [...Object.keys(parts), ...Object.keys(stats)],
  async fetch() {
    const { meta, records, coverage_records, regret_records } = await fetchJson<Dataset>(feed);
    check(meta?.metric === 'spearman' && Array.isArray(records) && records.length === meta.counts?.records, 'metric or record count changed');
    check(Array.isArray(meta.environments) && meta.environments.length === cells.length && cells.every(([, name]) => meta.environments.includes(name)), 'unexpected environments');
    check(Array.isArray(meta.methods) && Array.isArray(meta.models) && Array.isArray(meta.backbones), 'missing method or model list');
    const methods = new Map(meta.methods.map((m) => [m.name, m.family]));
    check(methods.size === meta.methods.length && methods.size === meta.counts.methods, 'invalid method index');
    function index<T extends Run>(data: T[]) {
      check(Array.isArray(data) && data.length, 'missing results table');
      const map = new Map<string, T>();
      for (const r of data) {
        const key = id(r);
        check(!map.has(key), 'duplicate measurement');
        check(meta.environments.includes(r.environment) && meta.models.includes(r.model) && r.model?.trim() && r.method?.trim() && r.family?.trim() && methods.get(r.method) === r.family, 'unknown measurement labels');
        check(['text', 'image'].includes(r.modality) && (r.metric_type === 'global' ? ['q', 'v'].includes(r.signal) : r.metric_type === 'state-local' && r.signal === 'q'), 'unrecognized protocol');
        map.set(key, r);
      }
      return map;
    }
    const scores = index(records);
    const coverage = index(coverage_records);
    const regret = index(regret_records);
    const rows: LeaderboardRow[] = [];
    const present = new Set<string>();
    for (const first of records) {
      if (first.environment !== environments.terminal || first.signal !== 'q' || first.metric_type !== 'state-local' || first.modality !== 'text') continue;
      const group = cells.map(([, environment]) => scores.get(id({ ...first, environment })));
      if (!group.every((r): r is Score => !!r)) continue;
      check(meta.backbones.includes(first.model), 'unknown backbone');
      const metrics: Record<string, number> = {};
      for (const [i, r] of group.entries()) {
        const [k] = cells[i];
        const c = r.coverage;
        const g = regret.get(id(r));
        check(rho(r.spearman) && nonnegative(r.spearman_std), 'invalid correlation or dispersion');
        check(c?.kind === 'exact' && counts.every((field) => Number.isSafeInteger(c[field]) && c[field] >= 0), 'expected exact counts');
        check(c.num_valid > 0 && c.num_valid + c.num_skipped === c.num_points && c.num_partial <= c.num_valid, 'inconsistent coverage');
        check(g && exact(c, g.coverage) && exact(c, coverage.get(id(r))?.coverage ?? null), 'missing or conflicting coverage');
        check(nonnegative(g.regret) && nonnegative(g.regret_std), 'invalid regret');
        metrics[k] = r.spearman;
        metrics[k + 'Std'] = r.spearman_std!;
        metrics[k + 'Regret'] = g.regret;
        metrics[k + 'RegretStd'] = g.regret_std;
        metrics[k + 'Points'] = c.num_points;
        metrics[k + 'Valid'] = c.num_valid;
        metrics[k + 'Skipped'] = c.num_skipped;
        metrics[k + 'Partial'] = c.num_partial;
        if (k === 'terminal') continue;
        for (const [suffix, signal, modality] of [['ImageQ', 'q', 'image'], ['TextV', 'v', 'text']]) {
          const alt = scores.get(id({ ...r, signal, modality, metric_type: 'global' }));
          if (!alt) continue;
          check(rho(alt.spearman) && alt.spearman_std === null, 'changed global measurement');
          metrics[k + suffix] = alt.spearman;
        }
      }
      metrics.meanRho = group.reduce((sum, r) => sum + r.spearman, 0) / cells.length;
      rows.push({ model: first.model, setting: first.method + ' · ' + first.family + ' · text', score: metrics.meanRho, metrics });
      present.add(first.model);
    }
    check(rows.length && meta.backbones.every((name) => present.has(name)), 'no complete results for a backbone');
    return rows;
  },
};
export default board;
