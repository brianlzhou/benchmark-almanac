// The first leaderboard on this page is Coding. Match its seven routers to
// chart series using the provider, the displayed coding score and the cost.
// Only the overall series contains the full index. The chart also contains
// single-model reference runs, which are not routers.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { valsView } from './vals-index.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const page = 'https://www.vals.ai/benchmarks/vals_router_index';
const routers = new Map([
  ['Applied Compute|Shift-X', 'shift/shift-x-sol-deepseek-flash'],
  ['Fireworks|Nexus Auto with Sol', 'fireworks/firerouter-sol'],
  ['Fireworks|Nexus Auto with Opus', 'fireworks/firerouter'],
  ['Ramp|Router', 'ramp/switchyard'],
  ['OpenRouter|Jev Router', 'openrouter/typesafe/jev-router'],
  ['OpenRouter|Auto Router', 'openrouter/openrouter/auto'],
  ['Sakana|Fugu Max', 'sakana/fugu-max-v1.0'],
]);
const labels: Record<string, string> = {
  overall: 'Full Index', coding: 'Coding', finance_agent: 'Finance Agent', emb: 'EMB',
  terminal_bench_4: 'Terminal-Bench 4.0', vibe_code_bench: 'Vibe Code Bench',
  code_migration: 'Code Migration', legal_research: 'Legal Research',
  legal_agent_benchmark: 'HLAB', tax_agent_bench: 'Tax Agent Bench',
};
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  accuracy: { name: 'Full index accuracy before rounding', unit: '%', better: 'higher' },
};
for (const [task, name] of Object.entries(labels)) {
  if (task !== 'overall') parts[task] = { name, group: task === 'coding' ? 'Combined tasks' : 'Benchmark' };
  const suffix = task === 'overall' ? '' : ':' + task;
  stats['cost' + suffix] = { name: name + ' cost per test', unit: 'usd', better: 'lower' };
  stats['latency' + suffix] = { name: name + ' duration per test', unit: 'seconds', better: 'lower' };
  stats['stderr' + suffix] = { name: name + ' standard error', unit: '%' };
}
function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error('Vals Router Index: ' + detail);
}
function numeric(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
function near(raw: number, printed: string, digits: number) {
  const n = printed.replace(/^\$| ?%$/g, '');
  return /^\d+(\.\d+)?$/.test(n) && Math.abs(raw - Number(n)) <= 0.5 * 10 ** -digits + 1e-10;
}
function duration(seconds: number, value: string) {
  const m = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!m || !value || Number(m[2]) >= 60 || Number(m[3]) >= 60) return false;
  const displayed = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
  return Math.abs(seconds - displayed) < (m[1] && !m[3] ? 60 : 1);
}

export async function routerRows(html: string): Promise<LeaderboardRow[]> {
  const grids = tables(html).map(t => t.map(r => r.map(c => c.text)));
  const coding = grids.filter(t => t[0]?.join('|') === 'Rank|Model|Provider|Accuracy|Cost / Test|Duration / Test');
  const full = grids.filter(t => t[0]?.slice(0, 3).join('|') === 'Router|Score (Full Index)|Cost per test');
  check(coding.length === 1 && coding[0].length === routers.size + 1 &&
    text(html).includes('Vals Router Index leaderboard: Coding'), 'unexpected coding table');
  check(full.length === 1 && full[0].length >= 7, 'missing full index comparison');
  const view = await valsView(html);
  const md = view?.metadata;
  check(md?.benchmark_id === 'vals_router_index' && md.version === '1.0' && md.tasks &&
    Object.keys(md.tasks).length === Object.keys(labels).length &&
    Object.entries(labels).every(([k, v]) => md.tasks?.[k] === v), 'edition or task labels changed');
  const names = new Set<string>();
  const ranked = new Map<string, { accuracy: number; cost: number }>();
  const results = coding[0].slice(1).map((row, i) => {
    const [rank, model, provider, pct, price, time] = row;
    const key = routers.get(provider + '|' + model);
    check(row.length === 6 && rank === String(i + 1) && key && !names.has(key), 'unrecognized or duplicate router');
    names.add(key);
    const metrics: Record<string, number> = {};
    for (const task of Object.keys(labels)) {
      const run = view?.tasks?.[task]?.[key];
      check(run && numeric(run.accuracy) && run.accuracy <= 100 && numeric(run.cost_per_test) &&
        numeric(run.latency) && run.latency > 0 && numeric(run.stderr) && run.stderr <= 100, 'invalid ' + task + ' for ' + model);
      const suffix = task === 'overall' ? '' : ':' + task;
      metrics[task === 'overall' ? 'accuracy' : task] = run.accuracy;
      metrics['cost' + suffix] = run.cost_per_test;
      metrics['latency' + suffix] = run.latency;
      metrics['stderr' + suffix] = run.stderr;
    }
    check(pct.endsWith('%') && price.startsWith('$') && near(metrics.coding, pct, 2) &&
      near(metrics['cost:coding'], price, 2) && duration(metrics['latency:coding'], time), 'coding mismatch for ' + model);
    ranked.set(model + ' (' + provider + ')', metrics as { accuracy: number; cost: number });
    return { model, score: metrics.accuracy, cost: metrics.cost, metrics };
  });
  // The full index comparison currently prints six of the seven router names.
  for (const [name, accuracy, cost] of full[0].slice(1)) {
    const metrics = ranked.get(name);
    check(metrics && accuracy?.endsWith('%') && cost?.startsWith('$') &&
      near(metrics.accuracy, accuracy, 1) && near(metrics.cost, cost, 2), 'full index mismatch for ' + name);
    ranked.delete(name);
  }
  return results;
}

const board: Leaderboard = {
  benchmark: 'vals-router-index', url: page, feed: page,
  terms: 'Vals AI publishes the router leaderboard and the chart data on its public benchmark page.',
  headline: 'The full index covers eight benchmarks. The coding comparison combines three of them.',
  parts, stats, exactMetrics: [...Object.keys(parts), ...Object.keys(stats)],
  chart: { title: 'Full index accuracy versus cost', x: { key: 'cost', label: 'Cost per test', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Accuracy', unit: '%', better: 'higher' } },
  async fetch() { return routerRows(await fetchText(page)); },
};
export default board;
