import type { BoardPart, Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const feed = 'https://frontierharness.org/leaderboard/eval-data.json';
const names: Record<string, string> = {
  codex: 'Codex',
  'dsh-creator': 'DSH Creator',
  'claude-code': 'Claude Code',
  'pi-responses': 'Pi',
  'dsh-standard': 'DSH Standard',
  'dsh-ptc': 'DSH PTC',
  'kimi-code': 'Kimi Code',
  'dsh-minimal': 'DSH Minimal',
  'oh-my-pi': 'Oh My Pi',
  exo: 'Exo Harness',
  hermes: 'Hermes',
  opencode: 'OpenCode',
};
type Result = {
  name: string;
  pass_rate: number;
  expected: number;
  completed: number;
  successful: number;
  mean_input_tokens: number;
  mean_output_tokens: number;
  input_tokens_coverage: number;
  output_tokens_coverage: number;
  median_duration_seconds: number;
  effective_cost_per_pass: number;
  cache_hit_rate_typical: number;
};
type Task = { id: string; title: string; successful: number };
type Attempt = { id: string; success: boolean; status: string };
type Scores = {
  model: string;
  overview: { checkpoint_tasks: number; completed_cells: number; successful_cells: number };
  tasks: Task[];
  harnesses: (Result & {
    task_details: Attempt[];
    termination_anomalies: number;
    mean_turns: number;
    effective_cost_coverage: number;
    cache_hit_rate_typical_q1: number;
    cache_hit_rate_typical_q3: number;
  })[];
};
function check(test: unknown): asserts test {
  if (!test) throw Error('FrontierHarness Eval v1.0 coverage or scoring changed');
}
const board: Leaderboard = {
  benchmark: 'frontierharness-eval-v1',
  url: 'https://frontierharness.org/leaderboard/v1.0/',
  feed,
  terms: 'Runta publishes aggregate FrontierHarness Eval v1.0 results in its public leaderboard file.',
  harnesses: 'system',
  headline: 'Each harness used Kimi K3 for one attempt on each of 30 tasks. The pass rate counts successful attempts.',
  chart: {
    title: 'Pass rate versus cost per pass',
    x: { key: 'costPerPass', label: 'Effective cost per pass', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Pass rate', unit: '%', better: 'higher' },
  },
  stats: {
    turns: { name: 'Mean turns on successful tasks', unit: 'count' },
    anomalies: { name: 'Termination anomalies', unit: 'count', better: 'lower' },
    costCoverage: { name: 'Effective cost coverage', unit: '%', better: 'higher' },
    cacheQ1: { name: 'Cache hit rate, first quartile', unit: '%' },
    cacheQ3: { name: 'Cache hit rate, third quartile', unit: '%' },
    inputTokens: { name: 'Mean input tokens', unit: 'tokens', better: 'lower' },
    outputTokens: { name: 'Mean output tokens', unit: 'tokens', better: 'lower' },
    inputCoverage: { name: 'Input token coverage', unit: '%', better: 'higher' },
    outputCoverage: { name: 'Output token coverage', unit: '%', better: 'higher' },
    passes: { name: 'Successful attempts', unit: 'count', better: 'higher' },
    costPerPass: { name: 'Effective cost per pass', unit: 'usd', better: 'lower' },
    cacheHit: { name: 'Typical cache hit rate', unit: '%', better: 'higher' },
    medianTime: { name: 'Median duration', unit: 'seconds', better: 'lower' },
  },
  exactMetrics: ['costPerPass', 'cacheHit', 'medianTime', 'inputTokens', 'outputTokens', 'turns', 'cacheQ1', 'cacheQ3'],
  async fetch() {
    const { model, overview, harnesses, tasks } = await fetchJson<Scores>(feed);
    check(model === 'k3' && overview.checkpoint_tasks === 30 && overview.completed_cells === 360);
    check(harnesses.length === 12 && new Set(harnesses.map((h) => h.name)).size === 12);
    check(overview.successful_cells === harnesses.reduce((n, h) => n + h.successful, 0));
    const parts: Record<string, BoardPart> = {};
    const taskNames = new Map<string, string>();
    const successes = new Map<string, number>();
    check(tasks.length === 30 && tasks.filter((t) => t.id.startsWith('terminal-bench/')).length === 21);
    for (const t of tasks) {
      check(t.title && !taskNames.has(t.id) && /^(terminal-bench|datacurve)\//.test(t.id));
      const key = t.id.replace(/[^a-z0-9]/gi, '_');
      check(!Object.hasOwn(parts, key));
      taskNames.set(t.id, key);
      parts[key] = { name: t.title, group: t.id.startsWith('terminal-bench/') ? 'Terminal-Bench' : 'DeepSWE' };
    }
    const rows = harnesses.map((h) => {
      check(Object.hasOwn(names, h.name) && h.expected === 30 && h.completed === 30 && Number.isInteger(h.successful));
      check(h.successful >= 0 && h.successful <= 30 && Math.abs(h.pass_rate * 30 - h.successful) < 1e-8);
      check([h.pass_rate, h.median_duration_seconds, h.effective_cost_per_pass, h.cache_hit_rate_typical].every(Number.isFinite));
      check([h.mean_input_tokens, h.mean_output_tokens].every((x) => Number.isFinite(x) && x > 0));
      check(h.input_tokens_coverage === 1 && h.output_tokens_coverage === 1);
      check(Number.isInteger(h.termination_anomalies) && h.termination_anomalies >= 0 && Number.isFinite(h.mean_turns));
      check(h.effective_cost_coverage >= 0 && h.effective_cost_coverage <= 1);
      check(
        h.cache_hit_rate_typical_q1 >= 0 &&
          h.cache_hit_rate_typical_q1 <= h.cache_hit_rate_typical &&
          h.cache_hit_rate_typical_q3 >= h.cache_hit_rate_typical &&
          h.cache_hit_rate_typical_q3 <= 1,
      );
      const scores: Record<string, number> = {};
      check(h.task_details.length === tasks.length);
      for (const t of h.task_details) {
        const key = taskNames.get(t.id);
        check(
          key && !Object.hasOwn(scores, key) && typeof t.success === 'boolean' && t.status === (t.success ? 'success' : 'failure'),
        );
        scores[key] = t.success ? 100 : 0;
        successes.set(t.id, (successes.get(t.id) ?? 0) + Number(t.success));
      }
      check(Object.values(scores).filter((x) => x === 100).length === h.successful);
      return {
        model: 'Kimi K3',
        harness: names[h.name],
        setting: 'One attempt per task',
        trials: 1,
        score: 100 * h.pass_rate,
        metrics: {
          inputTokens: h.mean_input_tokens,
          outputTokens: h.mean_output_tokens,
          inputCoverage: 100 * h.input_tokens_coverage,
          outputCoverage: 100 * h.output_tokens_coverage,
          passes: h.successful,
          costPerPass: h.effective_cost_per_pass,
          cacheHit: 100 * h.cache_hit_rate_typical,
          medianTime: h.median_duration_seconds,
          turns: h.mean_turns,
          anomalies: h.termination_anomalies,
          costCoverage: 100 * h.effective_cost_coverage,
          cacheQ1: 100 * h.cache_hit_rate_typical_q1,
          cacheQ3: 100 * h.cache_hit_rate_typical_q3,
          ...scores,
        },
      };
    });
    check(tasks.every((t) => successes.get(t.id) === t.successful));
    board.parts = parts;
    return rows;
  },
};
export default board;
