import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchJson } from '../lib/util.ts';

// Both files come from the project site. Overall cost is in leaderboard.json.
// Each accelerator's cost and search history come from search.json.
const repo = 'https://raw.githubusercontent.com/kernelrank/kernelrank.github.io/main/data/';
const url = 'https://kernelrank.github.io/';
const devices = { rtx: 'RTX PRO 6000', zhenwu: 'Zhenwu 810E', ascend: 'Ascend 950PR' };
const names = { overall: 'Overall', ...devices };
const efforts = new Map([
  ['Gemini 4 Neon', 'medium'], ['GPT-6.2 Astra', 'medium'], ['Qwen4 Max', 'xhigh'],
  ['DeepSeek V4.1 Flash', 'max'], ['Kimi K3.1 Pro', 'max'], ['GLM-5.3', 'max'],
  ['MiniMax M4', 'max'], ['MiniMax M3.1 Flash', 'max'],
]);
interface Entry {
  backend: string; model: string; rank: number; score: number; speed: number; correctness: number;
  savings: number; passed: number; tasks: number; cost: number | null;
}
interface Search { model: string; candidate: number[]; tokens: (number | null)[]; cost: number }
interface Rankings { backends: string[][]; entries: Entry[] }
type Histories = Record<string, Search[]>;
const round = (v: number) => Number(v.toFixed(2));
const nonnegative = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

const stats: Record<string, BoardStat> = {};
for (const [k, label] of Object.entries(names)) {
  const prefix = k === 'overall' ? '' : label + ' · ';
  stats[k + 'Rank'] = { name: prefix + 'Rank', unit: 'count', better: 'lower' };
  stats[k + 'Speed'] = { name: prefix + 'Latency points', unit: 'score', better: 'higher', note: 'Latency savings contribute up to 80 points.' };
  stats[k + 'Correct'] = { name: prefix + 'Correctness points', unit: 'score', better: 'higher', note: 'First attempts and independent retests contribute up to 20 points.' };
  stats[k + 'Saved'] = { name: prefix + 'Latency saved', unit: '%', better: 'higher' };
  stats[k + 'Passed'] = { name: prefix + 'Retests passed', unit: 'count', better: 'higher' };
  stats[k + 'Tasks'] = { name: prefix + 'Retests', unit: 'count' };
  stats[k + 'Speedup'] = { name: prefix + 'Equivalent speedup', unit: 'speedup', better: 'higher' };
  if (prefix) stats[k + 'Cost'] = { name: prefix + 'Estimated API cost per task', unit: 'usd', better: 'lower' };
}

function uniqueModels<T extends { model: string }>(records: T[]) {
  const map = new Map(records.map(x => [x.model, x]));
  if (map.size !== records.length || map.size < efforts.size ||
      [...map.keys()].some(s => typeof s !== 'string' || !s.trim() || s.trim() !== s) ||
      [...efforts.keys()].some(s => !map.has(s))) throw new Error('Missing or duplicate KernelRank system');
  return map;
}

function ranked(records: Entry[]) {
  const models = uniqueModels(records);
  const ordered = [...records].sort((a, b) => a.rank - b.rank);
  if (ordered.some((e, i) => e.rank !== i + 1 || (i > 0 && e.score > ordered[i - 1].score))) {
    throw new Error('Inconsistent KernelRank positions');
  }
  return models;
}

function validEntry(e: Entry, count: number) {
  const total = e.backend === 'overall';
  if (e.tasks !== (total ? 60 : 20) || !Number.isInteger(e.rank) || e.rank < 1 || e.rank > count ||
      !Number.isInteger(e.passed) || e.passed < 0 || e.passed > e.tasks ||
      ![e.speed, e.correctness, e.savings, e.score].every(nonnegative) ||
      e.speed > 80 || e.correctness > 20 || e.savings >= 100 || !near(e.speed, 0.8 * e.savings) ||
      !near(e.score, e.speed + e.correctness) || (total ? !nonnegative(e.cost) : e.cost !== null)) {
    throw new Error('Unexpected KernelRank scoring rule or task count');
  }
}

// The public search curves describe the best result so far. A missing token
// checkpoint is not a zero. Search performance is separate from the final retest.
function curves(device: string, name: string, records: Search[], retrieved: string): MeasureTable[] {
  for (const r of records) {
    if (!nonnegative(r.cost) || !Array.isArray(r.candidate) || r.candidate.length !== 81 ||
        r.candidate[0] !== 0 || r.candidate.some((v, i) => !nonnegative(v) || v > 1 || (i > 0 && v < r.candidate[i - 1])) ||
        !Array.isArray(r.tokens) || r.tokens.length !== 2 || r.tokens.some(v => v !== null && (!nonnegative(v) || v > 1))) {
      throw new Error('Invalid KernelRank search curve');
    }
  }
  const definition = 'Mean latency saving of the best qualifying implementation found within this budget, before the independent retest.';
  const tables: MeasureTable[] = [];
  for (let start = 0; start <= 80; start += 10) {
    const end = Math.min(start + 9, 80);
    const labels = Array.from({ length: end - start + 1 }, (_, i) => String(i + start));
    const tokens = end === 80;
    if (tokens) labels.push('1M tokens', '7M tokens');
    tables.push({
      key: 'search-' + device + '-' + start, title: name + ' · ' + (tokens ? '80 evaluations and token budgets' : start + '–' + end + ' evaluations'),
      source: url + '#budgets', locator: 'Search budgets, ' + name + ', data/search.json', retrieved,
      condition: 'Each numbered column gives the maximum candidate evaluations per task. Savings use the 20 tasks on this device.',
      ...(tokens ? { note: 'The last two columns limit reported tokens per task. A blank means the recorded search did not cover that budget.' } : {}),
      columns: labels.map(label => ({ name: label, definition, unit: '%', better: 'higher', kind: 'score' })),
      rows: records.map(r => ({
        label: r.model,
        values: [...r.candidate.slice(start, end + 1), ...(tokens ? r.tokens : [])].map(v => v === null ? null : Number((100 * v).toFixed(1))),
      })),
    });
  }
  return tables;
}

export function kernelRank(data: Rankings, history: Histories, day: string) {
  if (JSON.stringify(data.backends.map(row => [row[0], row.at(-1)])) !== JSON.stringify(Object.entries(names)) ||
      Object.keys(history).sort().join() !== Object.keys(devices).sort().join() ||
      data.entries.some(r => !Object.hasOwn(names, r.backend))) throw new Error('KernelRank devices changed');
  const whole = ranked(data.entries.filter(e => e.backend === 'overall'));
  const tables: MeasureTable[] = [];
  const parts = Object.entries(devices).map(([id, name]) => {
    const scores = ranked(data.entries.filter(e => e.backend === id));
    const search = uniqueModels(history[id]);
    if (scores.size !== whole.size || search.size !== whole.size) throw new Error('Incomplete KernelRank device');
    tables.push(...curves(id, name, history[id], day));
    return { id, scores, search };
  });
  const rows: LeaderboardRow[] = [];
  for (const [model, overall] of whole) {
    const metrics: Record<string, number> = {};
    const add = (e: Entry) => {
      validEntry(e, whole.size);
      const k = e.backend;
      metrics[k + 'Rank'] = e.rank;
      metrics[k + 'Speed'] = round(e.speed);
      metrics[k + 'Correct'] = round(e.correctness);
      metrics[k + 'Saved'] = round(e.savings);
      metrics[k + 'Passed'] = e.passed;
      metrics[k + 'Tasks'] = e.tasks;
      // The site's app.js converts mean savings to equivalent speedup.
      metrics[k + 'Speedup'] = round(1 / (1 - e.savings / 100));
    };
    add(overall);
    let passed = 0, cost = 0, total = 0, speed = 0;
    for (const { id, scores, search } of parts) {
      const entry = scores.get(model), curve = search.get(model);
      if (!entry || !curve) throw new Error('Missing KernelRank model on ' + id);
      add(entry);
      metrics[id] = round(entry.score);
      metrics[id + 'Cost'] = round(curve.cost);
      passed += entry.passed;
      cost += curve.cost;
      total += entry.score;
      speed += entry.speed;
    }
    // Only publish the authors' explicit overall fields. These cross-checks
    // catch mismatched revisions of the two files.
    if (!near(total, 3 * overall.score) || !near(speed, 3 * overall.speed) ||
        !near(cost, 3 * overall.cost!) || passed !== overall.passed) {
      throw new Error('Inconsistent KernelRank totals');
    }
    rows.push({
      model: model === 'DeepSeek V4.1 Flash' ? model + ' (snapshot unspecified)' : model,
      setting: efforts.get(model), score: round(overall.score), cost: round(overall.cost!), metrics,
      preserveCostPrecision: true, preserveScorePrecision: true,
    });
  }
  return { rows, tables: { kernelrank: tables } };
}
async function load(day: string) {
  const results = await fetchJson<Rankings>(repo + 'leaderboard.json');
  const search = await fetchJson<Histories>(repo + 'search.json');
  return kernelRank(results, search, day);
}
const board: Leaderboard = {
  benchmark: 'kernelrank', url: url + '#leaderboard', feed: repo + 'leaderboard.json',
  terms: 'The KernelRank authors publish the leaderboard and search budgets in their public project repository. Scores and costs come from their evaluation.',
  headline: 'Each device contributes equally. Latency savings count for 80 points and correctness for 20. API costs are estimates per task.',
  parts: devices, stats, exactMetrics: [...Object.keys(devices), ...Object.keys(stats)],
  chart: {
    title: 'Speedup vs. API cost',
    x: { key: 'cost', label: 'Estimated API cost per task', unit: '$', better: 'lower', log: true },
    y: { key: 'overallSpeedup', label: 'Equivalent speedup', unit: '×', better: 'higher' },
    note: 'The authors compare independent retest speedup with the estimated API cost for each completed search.',
  },
  fetchWithTables: (_, day) => load(day),
  fetch: async () => (await load(new Date().toISOString().slice(0, 10))).rows,
};
export default board;
