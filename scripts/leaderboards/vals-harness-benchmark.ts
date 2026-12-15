// The public page has three tables, one per model. Its versioned chart supplies all five components.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { valsView, VALS_TERMS } from './vals-index.ts';

const url = 'https://www.vals.ai/benchmarks/harness-benchmark';
const parts: Record<string, string> = {
  code_migration: 'Code Migration',
  programbench: 'ProgramBench (Almost Resolved)',
  swebench_multimodal: 'SWE-bench Multimodal',
  terminal_bench: 'Terminal-Bench 4',
  vcb: 'Vibe Code Bench',
};
const stats: Record<string, BoardStat> = {
  latency: { name: 'Mean time per task', unit: 'seconds', better: 'lower' },
  stderr: { name: 'Score standard error', unit: '%' },
  steps: { name: 'Steps across all tasks', unit: 'count' },
  toolCalls: { name: 'Tool calls across all tasks', unit: 'count' },
  launches: { name: 'Subagent launches across all tasks', unit: 'count' },
};
for (const [key, label] of Object.entries(parts)) {
  stats[key + 'Time'] = { name: label + ' mean time per task', unit: 'seconds', better: 'lower' };
  stats[key + 'Cost'] = { name: label + ' mean cost per task', unit: 'usd', better: 'lower' };
  stats[key + 'Error'] = { name: label + ' standard error', unit: '%' };
}
const number = (value: unknown, max = Infinity): number => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > max) throw new Error('Invalid Vals run');
  return value;
};
type Point = { key: [number, string]; modelLabel: [number, string]; harness: [number, string]; score: [number, number] };
const board: Leaderboard = {
  benchmark: 'vals-harness-benchmark',
  harnesses: 'system',
  url,
  feed: url,
  terms: VALS_TERMS,
  parts,
  stats,
  chart: {
    title: 'Score vs. cost by harness',
    x: { key: 'cost', label: 'Cost per test', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Score', unit: '%', better: 'higher' },
  },
  exactMetrics: Object.keys(stats),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(url);
    const view = await valsView(html);
    const md = view?.metadata;
    if (
      !view?.tasks?.overall ||
      md?.benchmark_id !== 'harness_benchmark' ||
      md.version !== '1' ||
      Object.entries(parts).some(([k, v]) => md.tasks?.[k] !== v)
    )
      throw new Error('Unknown Vals Harness edition');
    const raw = html.match(/props="(\{&quot;points&quot;:[^"]+)"/)?.[1];
    if (!raw) throw new Error('Missing Vals scatter chart');
    const data = JSON.parse(text(raw)) as { points: [number, [number, Point][]] };
    const points = data.points[1].map(([, p]) => p);
    const runs = view.tasks;
    const count = Object.keys(runs.overall).length;
    if (count < 9 || count !== points.length || count !== new Set(points.map((p) => p.key[1])).size)
      throw new Error('Incomplete Vals Harness chart');
    const totals = new Map<string, Record<string, number>>();
    for (const m of html.matchAll(/aria-label="([^"]+ with [^"]+): ([\d,]+) (steps|tool calls|subagent launches)"/g)) {
      const metric = m[3] === 'steps' ? 'steps' : m[3] === 'tool calls' ? 'toolCalls' : 'launches';
      const values = totals.get(m[1]) ?? {};
      values[metric] = Number(m[2].replaceAll(',', ''));
      totals.set(m[1], values);
    }
    return points.map((p) => {
      const id = p.key[1],
        r = runs.overall[id];
      const match = /^(.+) \((Medium)\)$/.exec(p.modelLabel[1]);
      if (!match || !r?.harness || p.harness[1] !== r.harness || p.score[1] !== r.accuracy)
        throw new Error('Vals run identity changed: ' + id);
      const score = number(r.accuracy, 100);
      const name = match[1] + ' with ' + r.harness;
      const counts = totals.get(name);
      if (
        counts?.steps == null ||
        counts.toolCalls == null ||
        (counts.launches == null && !html.includes('aria-label="' + name + ': no subagent tool"'))
      )
        throw new Error('Missing Vals execution totals for ' + name);
      const metrics: Record<string, number> = { ...counts, latency: number(r.latency), stderr: number(r.stderr) };
      let sum = 0;
      for (const key of Object.keys(parts)) {
        const sub = runs[key]?.[id];
        if (!sub || sub.harness !== r.harness) throw new Error('Missing Vals component: ' + key);
        sum += metrics[key] = number(sub.accuracy, 100);
        metrics[key + 'Time'] = number(sub.latency);
        metrics[key + 'Cost'] = number(sub.cost_per_test);
        metrics[key + 'Error'] = number(sub.stderr);
      }
      if (Math.abs(score - sum / Object.keys(parts).length) > 0.0011) throw new Error('Vals scoring changed: ' + id);
      return { model: match[1], setting: match[2].toLowerCase(), harness: r.harness, score, cost: number(r.cost_per_test), metrics };
    });
  },
};
export default board;
