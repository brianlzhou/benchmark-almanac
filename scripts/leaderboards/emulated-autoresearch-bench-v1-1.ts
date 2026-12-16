import { fetchJson } from '../lib/util.ts';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';

// Emulated calls this release v1.1 in the changelog and v1.2 in its data requests.
const feed = 'https://www.autoresearch-bench.com/api/fleet/v1.2';

// The public fleetModel registry maps the requested model to its display name and agent.
// arx grades submissions. It is distinct from the agent that produced each one.
const agents = new Map<string, [string, string]>([
  ['claude-fable-5-2', ['Claude Fable 5.2', 'Claude Code']],
  ['claude-opus-5-5', ['Claude Opus 5.5', 'Claude Code']],
  ['gemini-4-carbon-high', ['Gemini 4 Carbon', 'Antigravity']],
  ['gemini-4-neon-xhigh', ['Gemini 4 Neon', 'Antigravity']],
  ['gpt-6.2-astra', ['GPT-6.2 Astra', 'Codex']],
  ['gpt-6.2-sol', ['GPT-6.2 Sol', 'Codex']],
  ['inkling-small-1102-rc17', ['Inkling 2 Small', 'Claude Code']],
  ['moonshotai/Kimi-K3.1-Pro', ['Kimi K3.1 Pro', 'Kimi Code CLI']],
]);

// Task labels and categories come from the v1.1 leaderboard.
export const emulatedTasks: Record<string, BoardPart> = {
  'cherimoya-triton-training': { name: 'Triton training-kernel speedup', group: 'Optimization' },
  'circuit-tracer-speedup': { name: 'Attribution graph speedup on Qwen3-4B', group: 'Optimization' },
  'dbscan-speedup': { name: 'DBSCAN clustering speedup', group: 'Optimization' },
  'hutter-prize-compression': { name: 'enwik8 compression', group: 'Optimization' },
  'qwen-multi-token-prediction-speedup': { name: 'Exact speculative decoding speedup', group: 'Optimization' },
  'triplexer-inverse-design': { name: 'Silicon triplexer inverse design', group: 'Optimization' },
  'ca1-realtime-position-decoding': { name: 'Real-time CA1 position decoding', group: 'Scientific ML' },
  'calcium-source-extraction': { name: 'Calcium imaging source extraction', group: 'Scientific ML' },
  'cell-instance-segmentation': { name: 'Cell instance segmentation', group: 'Scientific ML' },
  'ecg-digitization': { name: 'ECG image digitization', group: 'Scientific ML' },
  'glass-melt-structure': { name: 'Glass and melt structure from scattering', group: 'Scientific ML' },
  'manifold-representation': { name: 'Sparse additive representation learning', group: 'Scientific ML' },
  'strong-lensing-convergence': { name: 'Dark-matter substructure from strong gravitational lensing', group: 'Scientific ML' },
  'terrain-generation': { name: 'Terrain generation', group: 'Scientific ML' },
  'cell-labeling-computer-use': { name: 'Cell labeling through computer use', group: 'LLM training' },
  'math-post-training': { name: 'Post-training for competition mathematics', group: 'LLM training' },
  'ml-workflow-repair-post-training': { name: 'Post-training a terminal agent for ML workflow repair', group: 'LLM training' },
  'neiss-injury-coding': { name: 'NEISS injury coding', group: 'LLM training' },
  'polyglot-tooling-post-training': { name: 'Post-training a terminal agent for build-tooling failures', group: 'LLM training' },
  'posthog-company-onboarding': { name: 'PostHog company onboarding', group: 'LLM training' },
  'craftax': { name: 'Craftax policy training', group: 'Reinforcement learning' },
  'neural-mmo-3': { name: 'Neural MMO 3 policy training', group: 'Reinforcement learning' },
};

const lower = new Set([
  'ca1-realtime-position-decoding',
  'circuit-tracer-speedup',
  'glass-melt-structure',
  'hutter-prize-compression',
  'terrain-generation',
]);

interface Submission {
  at: string;
  status: string;
  valid: number | null;
  public: number | null;
  private: number | null;
  metrics?: Record<string, number>;
}
interface Run {
  run_id: string;
  task: string;
  model: string;
  requestedModel?: string;
  effort: string;
  preview?: boolean;
  qaClass?: string;
  published?: boolean;
  status: string;
  budgetHours: number;
  score: number | null;
  startedAt: string;
  curve: Submission[];
  costUsd: number | null;
  outputTokens: number | null;
  steps: number | null;
}
export interface EmulatedFeed {
  envs: Record<string, { env: string; direction: string; budgetHours: number; runs: Run[] }>;
}

const circuit = 'circuit-tracer-speedup';
const dbscan = 'dbscan-speedup';
const hours = [1, 3, 6, 9, 12];
const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
const present = (v: number | null): v is number => v !== null;
const fail = (reason: string): never => { throw new Error('Emulated Autoresearch Bench v1.1: ' + reason); };
function check(value: unknown, reason: string): asserts value {
  if (!value) fail(reason);
}
type Values = Record<string, number>;
function scalar(value: number, inverse: boolean): Values {
  check(Number.isFinite(value), 'invalid task result');
  if (inverse && value <= 0) return {};
  return { result: Math.max(0, value) };
}

// The publisher uses geometric mean speedup for circuit tracer, and normalizes
// each time and memory measurement separately for DBSCAN. Both override direction.
function measurements(task: string, values: Values): Values {
  if (task === circuit) {
    const { gpu_t48_seconds, gpu_t48_ct_seconds, cpu_t8_seconds, cpu_t8_ct_seconds } = values;
    check([gpu_t48_seconds, gpu_t48_ct_seconds, cpu_t8_seconds, cpu_t8_ct_seconds]
      .every((v) => Number.isFinite(v) && v > 0), 'missing circuit tracer time');
    return { result: Math.sqrt((gpu_t48_ct_seconds / gpu_t48_seconds) * (cpu_t8_ct_seconds / cpu_t8_seconds)) };
  }
  const result: Values = {};
  for (const [key, value] of Object.entries(values)) {
    if (!/^(cpu|cuda)_[a-z_]+_\d+[km]_(seconds|peak_gb)$/.test(key)) continue;
    check(Number.isFinite(value) && value > 0, 'invalid DBSCAN measurement');
    result[key] = value;
  }
  check(Object.keys(result).length, 'no DBSCAN measurements');
  return result;
}

interface Observed {
  run: Run;
  selected: Values;
  points: { hour: number; values: Values }[];
}

function observe(run: Run, inverse: boolean): Observed {
  const multi = run.task === circuit || run.task === dbscan;
  const start = Date.parse(run.startedAt);
  check(Number.isFinite(start) && Array.isArray(run.curve), 'missing run history');
  const points = [];
  let foundSelection = false;
  for (const p of run.curve) {
    if (p.status === 'failed' || p.valid === 0) continue;
    if (p.valid === null && p.status === 'cancelled') continue;
    check(p.status === 'scored' && p.valid === 1, 'unknown submission status');
    const when = Date.parse(p.at);
    check(Number.isFinite(when), 'invalid submission time');
    // The chart rounds elapsed hours to four decimals before sampling the steps.
    const hour = Number(((when - start) / 3_600_000).toFixed(4));
    if ((p.private ?? p.public) === run.score) foundSelection = true;
    const values = multi
      ? measurements(run.task, p.metrics ?? fail('missing measurements'))
      : scalar(p.private ?? p.public ?? fail('missing submission score'), inverse);
    points.push({ hour, values });
  }
  // For the two measurement tasks the board takes the last valid submission in
  // feed order. For scalar tasks the task's own selection is already in run.score.
  check(multi ? run.score === null : Number.isFinite(run.score), 'changed result format');
  check(run.curve.length && (multi || foundSelection), 'selected result missing from history');
  const selected = multi ? (points.at(-1)?.values ?? {}) : scalar(run.score!, inverse);
  return { run, selected, points };
}

function normalizer(values: Observed[], task: string, inverse: boolean) {
  const best = new Map<string, number>();
  // Include all valid submissions, even when the task selected a different result.
  for (const { selected, points } of values) {
    for (const v of [selected, ...points.map((p) => p.values)]) {
      for (const [key, n] of Object.entries(v)) {
        if (n <= 0) continue;
        const old = best.get(key);
        if (old === undefined || (inverse ? n < old : n > old)) best.set(key, n);
      }
    }
  }
  check(best.size === (task === dbscan ? 144 : 1), 'incomplete reference set for ' + task);
  return (values: Values) => {
    let sum = 0;
    for (const [key, divisor] of best) {
      const value = values[key];
      // An absent dimension earns zero but still counts toward the full denominator.
      if (value !== undefined) sum += inverse ? divisor / value : value / divisor;
    }
    return sum / best.size;
  };
}

type Cell = { score: number; curve: number[]; run: Run };
interface Entry {
  model: string;
  harness: string;
  setting: string;
  tasks: Map<string, Cell[]>;
}

function summarize({ model, setting, harness, tasks }: Entry): LeaderboardRow {
  const cells = [...tasks.values()];
  const parts = Object.fromEntries([...tasks].map(([k, v]) => [k, mean(v.map((r) => r.score))]));
  const metrics: Values = { ...parts, tasks: cells.length };
  const trials = cells.reduce((s, v) => s + v.length, 0);
  for (const [i, h] of hours.entries()) {
    metrics['bestAt' + h + 'h'] = mean(cells.map((v) => mean(v.map((r) => r.curve[i]!))));
  }
  // The publisher drops missing usage before averaging within each task and
  // then across tasks. A reported zero is an observation.
  function usage(field: 'costUsd' | 'outputTokens' | 'steps', name: string) {
    const groups = cells.map((v) => v.map((r) => r.run[field]).filter(present)).filter((v) => v.length);
    metrics[name + 'Runs'] = groups.reduce((s, a) => s + a.length, 0);
    metrics[name + 'Tasks'] = groups.length;
    return groups.length ? mean(groups.map(mean)) : undefined;
  }
  const cost = usage('costUsd', 'cost');
  const tokens = usage('outputTokens', 'token');
  const steps = usage('steps', 'step');
  if (steps !== undefined) metrics.steps = steps;
  const score = mean(Object.values(parts));
  return { model, setting, harness, score, trials, cost, tokens, preserveCostPrecision: true, metrics };
}

export function emulatedResults(data: EmulatedFeed): LeaderboardRow[] {
  check(data?.envs && Object.keys(data.envs).length === Object.keys(emulatedTasks).length, 'changed task set');
  const seen = new Set<string>();
  const entries = new Map<string, Entry>();
  for (const task of Object.keys(emulatedTasks)) {
    const env = data.envs[task];
    check(env?.env === task && env.budgetHours === 12 && Array.isArray(env.runs), 'missing v1.1 task ' + task);
    check(env.direction === (lower.has(task) ? 'lower' : 'higher'), 'changed direction for ' + task);
    const inverse = task === dbscan || (task !== circuit && lower.has(task));
    const observed: Observed[] = [];
    for (const run of env.runs) {
      if (run.preview || (run.budgetHours ?? 12) !== 12) continue;
      if (run.qaClass != null && !(run.qaClass === 'keep' && run.published === true)) continue;
      check(run.task === task && typeof run.run_id === 'string' && run.run_id && !seen.has(run.run_id), 'duplicate or misplaced run');
      seen.add(run.run_id);
      check(run.status === 'completed' || run.status === 'stopped', 'unexpected run status');
      check(typeof run.effort === 'string' && /^[a-z0-9-]+$/i.test(run.effort), 'missing or changed effort');
      for (const n of [run.costUsd, run.outputTokens, run.steps]) {
        check(n === null || (Number.isFinite(n) && n >= 0), 'invalid resource measurement');
      }
      observed.push(observe(run, inverse));
    }
    const norm = normalizer(observed, task, inverse);
    for (const { run, selected, points } of observed) {
      const requested = run.requestedModel ?? run.model;
      const agent = agents.get(requested);
      check(agent, 'unreviewed model and harness for ' + requested);
      const key = requested + '@' + run.effort;
      let entry = entries.get(key);
      if (!entry) {
        entry = { model: agent[0], harness: agent[1], setting: run.effort, tasks: new Map() };
        entries.set(key, entry);
      }
      const curve = hours.map(() => 0);
      for (const { hour, values } of points) {
        const value = norm(values);
        hours.forEach((h, i) => { if (hour <= h) curve[i] = Math.max(curve[i]!, value); });
      }
      const group = entry.tasks.get(task) ?? [];
      group.push({ score: norm(selected), curve, run });
      entry.tasks.set(task, group);
    }
  }
  // Protect the original two runs per task while allowing additional settings.
  for (const id of agents.keys()) {
    check([...entries].some(([key, entry]) => key.startsWith(id + '@') &&
      entry.tasks.size === Object.keys(emulatedTasks).length &&
      [...entry.tasks.values()].every((rows) => rows.length >= 2)), 'partial published runs for ' + id);
  }
  const rows = [...entries.values()].map(summarize).sort((a, b) => b.score - a.score);
  for (const [i, row] of rows.entries()) {
    row.metrics!.rank = i + 1;
    row.score = Number(row.score.toFixed(3));
  }
  return rows;
}

const stats: Record<string, BoardStat> = {
  rank: { name: 'Rank', unit: 'count', better: 'lower', note: 'Emulated ranks the entries before it rounds their scores.' },
  tasks: { name: 'Tasks with runs', unit: 'count' },
  cost: { name: 'API cost per run', unit: 'usd', better: 'lower', note: 'The board uses provider list prices. It averages available costs within each task and then across tasks.' },
  costRuns: { name: 'Runs with API costs', unit: 'count' },
  costTasks: { name: 'Tasks with API costs', unit: 'count' },
  tokens: { name: 'Output tokens per run', unit: 'tokens', better: 'lower', note: 'Each harness reports its own usage. Tasks with usage data count equally.' },
  tokenRuns: { name: 'Runs with output token counts', unit: 'count' },
  tokenTasks: { name: 'Tasks with output token counts', unit: 'count' },
  steps: { name: 'Steps per run', unit: 'count', better: 'lower', note: 'The board averages steps within each task and then across tasks.' },
  stepRuns: { name: 'Runs with step counts', unit: 'count' },
  stepTasks: { name: 'Tasks with step counts', unit: 'count' },
};
for (const h of hours) {
  stats['bestAt' + h + 'h'] = {
    name: 'Best score by hour ' + h, unit: 'score', better: 'higher',
    note: 'The time chart tracks each run’s best normalized submission so far. The ranking uses the result that each task selects.',
  };
}

const board: Leaderboard = {
  benchmark: 'emulated-autoresearch-bench-v1-1',
  url: 'https://www.autoresearch-bench.com/leaderboard',
  feed,
  terms: 'Emulated publishes these aggregate results and supporting runs in its public leaderboard feed.',
  harnesses: 'system',
  headline: 'Emulated normalizes each run against the best submission per task. It averages runs within each task, then averages the tasks equally. The v1.1 references are provisional.',
  chart: {
    title: 'Performance and effort',
    x: { key: 'cost', label: 'API cost per run', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Mean normalized score', unit: 'score', better: 'higher' },
    note: 'Each run covers one task. Emulated excludes missing costs and gives each task with a reported cost equal weight.',
  },
  parts: emulatedTasks,
  stats,
  exactMetrics: [...Object.keys(emulatedTasks), 'steps', ...hours.map((h) => 'bestAt' + h + 'h')],
  async fetch() {
    return emulatedResults(await fetchJson<EmulatedFeed>(feed));
  },
};
export default board;
