// Runta's public leaderboard offers a pooled tab and five tabs for individual models.
// Its client (js/live.js, raceLine and leaderboardOf) counts audited passes as failures,
// averages priced attempts within each task first, and pools cached and input tokens.
import { fetchJson } from '../lib/util.ts';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';

const feed = 'https://frontierharness.org/api/live';
const models = ['GLM-5.3', 'GLM-5.3-Flash', 'DeepSeek-V4.1-Flash-1017', 'Muse Spark Open', 'Kimi-K3'];
const profiles: Record<string, string> = {
  'deepseek-minimal': 'DSH Minimal',
  'deepseek-standard': 'DSH Standard',
  'deepseek-creator': 'DSH Creator',
  'deepseek-code': 'DSH Code',
  opencode: 'OpenCode v1',
  'opencode-2.2.7': 'OpenCode v2',
};
export type FrontierFeed = {
  complete: boolean;
  attempts: number;
  settings: { dataset: string };
  tasks: { name: string; subset: string }[];
  models: { label: string; provider: string; effort: string }[];
  harnesses: { id: string; label: string; version: string }[];
  outcomes: string[];
  finished_fields: string[];
  finished: unknown[][];
};

function check(test: unknown, what: string): asserts test {
  if (!test) throw new Error('FrontierHarness 1.1: ' + what);
}
function nonnegative(n: unknown): number {
  check(typeof n === 'number' && Number.isFinite(n) && n >= 0, 'invalid measurement');
  return n;
}
function index(n: unknown, length: number): number {
  check(typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < length, 'invalid trial index');
  return n;
}

type Task = { passes: number; count: number; usd: number; priced: number };
function group() {
  return { parts: new Map<string, Task>(), input: 0, cached: 0, seconds: 0, flagged: 0, timeouts: 0 };
}

export function frontierResults(data: FrontierFeed) {
  const { tasks, harnesses, models: labels, outcomes, finished_fields: fields, finished } = data;
  check(
    data.complete && data.settings?.dataset === 'frontier-harness-eval@v1.1.0' && data.attempts === 4,
    'incomplete or different edition',
  );
  check(
    labels.length === models.length &&
      new Set(labels.map((m) => m.label)).size === models.length &&
      labels.every((m) => models.includes(m.label) && m.provider === 'baseten' && m.effort === 'max'),
    'model setup changed',
  );
  check(
    harnesses.length === 22 && new Set(harnesses.map((h) => h.id)).size === 22 && harnesses.every((h) => h.id && h.label && h.version),
    'invalid harness list',
  );
  check(
    tasks.length === 62 &&
      new Set(tasks.map((t) => t.name)).size === 62 &&
      tasks.every((t) => t.name && (t.subset === 'tb21' || t.subset === 'tb4')) &&
      tasks.filter((t) => t.subset === 'tb21').length === 45,
    'invalid task list',
  );
  check(new Set(fields).size === fields.length && finished.length === 27280, 'incomplete feed');

  const parts: Record<string, BoardPart> = {};
  const names = new Map<string, string>();
  for (const [i, t] of [...tasks].sort((a, b) => a.name.localeCompare(b.name)).entries()) {
    const key = 'task' + String(i + 1).padStart(2, '0');
    parts[key] = { name: t.name, group: t.subset === 'tb21' ? 'Terminal-Bench 2.1' : 'Terminal-Bench 4' };
    names.set(t.name, key);
  }
  const columns = Object.fromEntries(fields.map((k, i) => [k, i]));
  const groups = harnesses.map(() => Array.from({ length: labels.length + 1 }, group));
  const seen = new Set<number>();
  for (const row of finished) {
    const task = index(row[columns.task], tasks.length);
    const h = index(row[columns.harness], harnesses.length);
    const m = index(row[columns.model], labels.length);
    const attempt = index(nonnegative(row[columns.attempt]) - 1, data.attempts);
    const key = ((h * labels.length + m) * tasks.length + task) * data.attempts + attempt;
    check(!seen.has(key), 'duplicate trial');
    seen.add(key);
    const outcome = outcomes[index(row[columns.outcome], outcomes.length)];
    check(['pass', 'fail', 'timeout'].includes(outcome), 'unscored trial');
    const flagged = index(row[columns.lookup], 3) > 0;
    const usd = row[columns.cost_usd];
    const input = row[columns.input_tokens];
    const cached = row[columns.cached_tokens];
    check((input === null && cached === null) || nonnegative(input) >= nonnegative(cached), 'invalid cache count');
    const part = names.get(tasks[task].name)!;
    for (const g of [groups[h][m], groups[h][labels.length]]) {
      const t = g.parts.get(part) ?? { passes: 0, count: 0, usd: 0, priced: 0 };
      if (outcome === 'pass' && !flagged) t.passes++;
      t.count++;
      if (usd !== null) {
        t.usd += nonnegative(usd);
        t.priced++;
      }
      g.parts.set(part, t);
      if (flagged) g.flagged++;
      if (outcome === 'timeout') g.timeouts++;
      g.seconds += nonnegative(row[columns.run_seconds]);
      if (input !== null) {
        g.input += nonnegative(input);
        g.cached += nonnegative(cached);
      }
    }
  }

  const rows: LeaderboardRow[] = [];
  for (const [h, config] of harnesses.entries()) {
    for (const [m, g] of groups[h].entries()) {
      const pooled = m === labels.length;
      const attempts = data.attempts * (pooled ? labels.length : 1);
      const total = tasks.length * attempts;
      let costSum = 0,
        priced = 0,
        passes = 0;
      const subscores: Record<string, number> = {};
      for (const key of Object.keys(parts)) {
        const r = g.parts.get(key);
        check(r && r.count === attempts && r.priced > 0, 'missing task coverage');
        costSum += r.usd / r.priced;
        passes += r.passes;
        priced += r.priced;
        subscores[key] = (100 * r.passes) / r.count;
      }
      check(g.input > 0 && passes > 0, 'missing input or pass count');
      const rate = passes / total;
      const cost = Math.round((1e6 * costSum) / tasks.length) / 1e6;
      const seconds = Math.round((1e3 * g.seconds) / total) / 1e3;
      rows.push({
        model: pooled ? 'Five-model average' : labels[m].label,
        models: pooled ? models : undefined,
        harness: profiles[config.id] ?? config.label,
        setting: 'Agent ' + config.version + ', Baseten, max reasoning',
        trials: data.attempts,
        score: 100 * rate,
        cost,
        metrics: {
          passes,
          attempts: total,
          priced,
          costPerPass: cost / rate,
          timePerPass: seconds / rate,
          seconds,
          cacheHit: (100 * g.cached) / g.input,
          flagged: g.flagged,
          timeouts: g.timeouts,
          ...subscores,
        },
      });
    }
  }
  return { parts, rows };
}

const board: Leaderboard = {
  benchmark: 'frontierharness-eval-v1-1',
  url: 'https://frontierharness.org/leaderboard/v1.1/',
  feed,
  terms: 'Runta publishes the completed trials and the scoring rules on its public leaderboard.',
  harnesses: 'system',
  headline:
    'Each model and harness ran four attempts per task. The five-model averages combine 1,240 attempts each. Runta counts flagged attempts as failures.',
  chart: {
    title: 'Pass rate versus average cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Pass rate', unit: '%', better: 'higher' },
    note: 'Runta averages the priced attempts for each task, then gives all 62 tasks equal weight.',
  },
  stats: {
    passes: { name: 'Successful attempts', unit: 'count', better: 'higher' },
    attempts: { name: 'Scored attempts', unit: 'count' },
    priced: { name: 'Attempts with a reported cost', unit: 'count' },
    costPerPass: { name: 'Cost per pass', unit: 'usd', better: 'lower' },
    timePerPass: { name: 'Time per pass', unit: 'seconds', better: 'lower' },
    seconds: { name: 'Mean time per task', unit: 'seconds', better: 'lower' },
    cacheHit: { name: 'Cache hit rate', unit: '%', better: 'higher' },
    flagged: { name: 'Flagged attempts', unit: 'count', better: 'lower' },
    timeouts: { name: 'Timeouts', unit: 'count', better: 'lower' },
  },
  exactMetrics: ['costPerPass', 'timePerPass', 'seconds', 'cacheHit'],
  async fetch() {
    const { parts, rows } = frontierResults(await fetchJson<FrontierFeed>(feed));
    board.parts = parts;
    return rows;
  },
};
export default board;
