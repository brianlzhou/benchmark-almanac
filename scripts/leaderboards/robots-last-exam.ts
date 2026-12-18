import { existsSync } from 'node:fs';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { dataPath, fetchText, key, readJson } from '../lib/util.ts';
import { notModel } from '../lib/not-models.ts';
import { shardOf } from '../lib/scores.ts';

const benchmark = 'robots-last-exam';
const page = 'https://robots-last-exam.com/leaderboard/';
const workflows = 16;
const feed = page + 'long-horizon.json';
const fields = ['id', 'name', 'brand', 'rate', 'cost', 'tokens', 'meanMinutes', 'meanSimMinutes'];
const counters = ['cost', 'tokens', 'wall', 'sim'] as const;
const carbon = 'gemini-4-carbon';

// The pilot is small enough that losing several models would pass the shared size check.
// Pin the website's identity keys, including the release suffix on DeepSeek.
const pilot = new Map<string, [string, string]>([
  ['claude-fable-5-2', ['Claude Fable 5.2', 'claude']],
  ['claude-opus-5-5', ['Claude Opus 5.5', 'claude']],
  ['gpt-6.2-astra', ['GPT-6.2 Astra', 'openai']],
  [carbon, ['Gemini 4 Carbon', 'gemini']],
  ['gpt-6-astra', ['GPT-6 Astra', 'openai']],
  ['qwen4-max', ['Qwen4-Max', 'qwen']],
  ['kimi-k3.1-pro', ['Kimi K3.1 Pro', 'kimi']],
  ['deepseek-v4-1-flash-261017', ['DeepSeek V4.1 Flash', 'deepseek']],
  ['minimax-m3.1-flash', ['MiniMax M3.1-Flash', 'minimax']],
]);

type Dict = Record<string, unknown>;
type Metrics = Record<string, number>;
type Entry = {
  id: string; name: string; brand: string; rate: number; cost: number;
  tokens: number; meanMinutes: number; meanSimMinutes: number;
};
type Workflow = Entry & {
  n: number; coverage: Record<typeof counters[number], number>; recordedSdkTokens?: number;
};

function requireField(valid: unknown, label: string): asserts valid {
  if (!valid) throw new Error('Robots’ Last Exam: review ' + label);
}

function record(value: unknown, label: string): Dict {
  requireField(value && typeof value === 'object' && !Array.isArray(value), label);
  return value as Dict;
}

function schema(value: Dict, keys: readonly string[], where: string) {
  requireField(Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k)), where + ' fields');
}

function parse(input: string, file: string): unknown {
  // Duplicate keys would silently replace an embodied score or a coverage count.
  let count = 0;
  const parsed: unknown = JSON.parse(input, (_key, value, context?: { source?: string }) => {
    // A JSON number can have more significant digits than the score store can represent.
    if (typeof value === 'number') {
      const literal = context?.source?.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
      requireField(literal === String(value), file + ' numeric precision');
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) count += Object.keys(value).length;
    return value;
  });
  const quoted = input.match(/"(?:[^"\\]|\\.)*"\s*:?/g) ?? [];
  requireField(quoted.filter(s => s.endsWith(':')).length === count, file + ' duplicate keys');
  return parsed;
}

function rate(value: unknown, n: number, label: string): asserts value is number {
  requireField(typeof value === 'number' && value >= 0 && value <= 100 &&
    Number.isInteger(value * n / 100), label + ' success rate');
}

function entries(body: unknown, long: true): Map<string, Workflow>;
function entries(body: unknown, long: false): Map<string, Entry>;
function entries(body: unknown, long: boolean): Map<string, Entry> {
  const scope = long ? 'complete workflows' : 'independent subtasks';
  requireField(Array.isArray(body) && body.length >= pilot.size, scope + ' roster');
  const names = new Set<string>();
  const out = new Map<string, Entry>();
  for (const item of body) {
    const r = record(item, scope);
    const { id, name, brand } = r;
    requireField(typeof id === 'string' && /^[a-z0-9][a-z0-9._-]*$/.test(id) && !out.has(id) &&
      typeof name === 'string' && name.replace(/\s+/g, ' ').trim() === name && key(name) && !names.has(key(name)) && !notModel(name) &&
      typeof brand === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(brand), scope + ' identity');
    const known = pilot.get(id);
    requireField(known ? known[0] === name && known[1] === brand : key(id) === key(name), scope + ' model ' + id);
    names.add(key(name));
    const place = scope + ' for ' + name;
    const extra = long && id === carbon ? ['recordedSdkTokens', 'costNote', 'timingNote'] : [];
    schema(r, long ? [...fields, 'n', 'coverage', ...extra] : fields, place);
    // The paper's pilot has 80 independent subtasks. A change to either denominator needs review.
    rate(r.rate, long ? workflows : 80, place);
    for (const k of ['cost', 'tokens', 'meanMinutes', 'meanSimMinutes']) {
      const v = r[k];
      requireField(typeof v === 'number' && Number.isFinite(v) && v > 0, place + ' ' + k);
    }
    if (long) {
      requireField(r.n === workflows, place + ' denominator');
      // The shared USD column keeps at most 15 significant figures.
      requireField(typeof r.cost === 'number' && Number(r.cost.toPrecision(15)) === r.cost, place + ' cost precision');
      const coverage = record(r.coverage, place + ' coverage');
      schema(coverage, counters, place + ' coverage');
      for (const k of counters) {
        const n = coverage[k];
        requireField(typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= workflows, place + ' ' + k + ' coverage');
      }
      // Zero reporting runs are explicit for Opus. The site still publishes cost and token estimates.
      if (id === carbon) {
        const tokens = r.recordedSdkTokens;
        requireField(typeof tokens === 'number' && Number.isSafeInteger(tokens) && tokens > 0 &&
          typeof r.costNote === 'string' && r.costNote.includes('Google API list-price estimate') &&
          coverage.cost === 8 && coverage.tokens === 8 && coverage.wall === 8 && coverage.sim === 8 &&
          Number((tokens / 8e6).toFixed(2)) === r.tokens &&
          typeof r.timingNote === 'string' && r.timingNote.includes('Six timings come from terminal reports.') &&
          r.timingNote.includes('last observed native clocks'), place + ' estimate notes');
      }
    }
    out.set(id, r as Entry);
  }
  for (const id of pilot.keys()) requireField(out.has(id), scope + ' missing ' + id);
  return out;
}

type Resolve = (name: string) => string | undefined;

export function projectRobotsLastExam(longBody: unknown, subBody: unknown, embodiedBody: unknown, resolve: Resolve, retrieved: string) {
  const long = entries(longBody, true);
  const sub = entries(subBody, false);
  const data = record(embodiedBody, 'embodied results');
  schema(data, ['bestCompleted', 'totalWorkflows', 'modelCount', 'workflowRateByModel'], 'embodied results');
  const byModel = record(data.workflowRateByModel, 'embodied roster');
  requireField(typeof data.bestCompleted === 'number' && data.totalWorkflows === workflows && data.modelCount === long.size &&
    sub.size === long.size && Object.keys(byModel).length === long.size, 'scope or roster size');

  const rows: LeaderboardRow[] = [];
  const embodied: MeasureTable = {
    key: 'embodied-workflows', title: 'Complete workflows in embodied mode',
    source: page + 'embodied.json', retrieved,
    locator: 'Leaderboard, Embodied mode column. The source maps workflowRateByModel by model ID.',
    condition: 'Each model attempts 16 complete workflows in embodied mode. The main ranking uses agent mode.',
    note: 'Across ' + long.size + ' models, the best result was ' + data.bestCompleted + ' out of 16 workflows.',
    columns: [{ name: 'Workflow success', definition: 'Share of the 16 workflows completed in embodied mode.', unit: '%', better: 'higher', kind: 'score' }],
    rows: [],
  };
  const mapped = new Set<string>();
  let best = 0;
  for (const [id, w] of long) {
    const s = sub.get(id);
    requireField(s && w.name === s.name && w.brand === s.brand && Object.hasOwn(byModel, id), 'scope alignment for ' + id);
    const v = byModel[id];
    rate(v, workflows, 'embodied ' + id);
    best = Math.max(best, v * workflows / 100);
    const model = resolve(w.name);
    requireField(!model || !mapped.has(model), 'duplicate catalog model ' + model);
    if (model) mapped.add(model);
    embodied.rows.push({ label: w.name, ...(model ? { model } : {}), setting: 'Embodied mode', values: [v] });
    // The standard tokens column counts output tokens only. Both feeds give token counts in millions.
    const metrics: Metrics = {
      workflowTokens: w.tokens, workflowMinutes: w.meanMinutes, workflowSimMinutes: w.meanSimMinutes,
      workflowCount: w.n, costReports: w.coverage.cost, tokenReports: w.coverage.tokens,
      wallReports: w.coverage.wall, simReports: w.coverage.sim,
      subtaskSuccess: s.rate, subtaskCost: s.cost, subtaskTokens: s.tokens,
      subtaskMinutes: s.meanMinutes, subtaskSimMinutes: s.meanSimMinutes,
    };
    if (w.recordedSdkTokens !== undefined) metrics.recordedSdkTokens = w.recordedSdkTokens;
    rows.push({
      model: w.name, setting: 'Agent mode', score: w.rate, cost: w.cost, metrics,
      preserveSourceNumbers: true, preserveCostPrecision: true,
    });
  }
  requireField(best === data.bestCompleted, 'embodied best count');
  return { rows, tables: { [benchmark]: [embodied] } };
}

// Check later additions and reporting coverage as well as the original nine models.
// The shared table refresh separately checks previously published embodied identities.
function retainCoverage(rows: LeaderboardRow[], resolve: Resolve) {
  const file = dataPath('scores', 'rows', shardOf(benchmark) + '.json');
  if (!existsSync(file)) return;
  type Stored = [string, string, string | null, string | null, number, unknown, unknown, unknown, Metrics?];
  const prior = readJson<{ rows: Stored[]; others?: Stored[] }>(file);
  const next = new Map(rows.map(r => [resolve(r.model) ?? '~' + r.model, r.metrics!]));
  for (const [group, prefix] of [[prior.rows, ''], [prior.others ?? [], '~']] as const) {
    for (const [board, id, setting, harness, , , , , old] of group) {
      if (board !== benchmark) continue;
      const metrics = next.get(prefix + id);
      requireField(metrics && setting === 'Agent mode' && harness === null &&
        Object.keys(old ?? {}).every(k => Object.hasOwn(metrics, k)), 'previous entry or fields for ' + id);
      for (const k of ['costReports', 'tokenReports', 'wallReports', 'simReports']) {
        requireField(metrics[k] >= (old?.[k] ?? 0), 'reduced ' + k + ' for ' + id);
      }
    }
  }
}

async function readBoard(resolve: Resolve, retrieved: string) {
  const get = (path: string) => fetchText(page + path, { redirect: 'error' }, 2, 20_000);
  // Read the renderer only as text. Its field and unit bindings distinguish the three files.
  const reads = await Promise.allSettled([
    get(''), get('redesign/redesign.js'), get('long-horizon.json'), get('models.json'), get('embodied.json'),
  ]);
  // Wait for all body hooks before the shared field watch moves to the next board.
  const [html, script, long, sub, embodied] = reads.map(r => {
    if (r.status === 'rejected') throw r.reason;
    return r.value;
  });
  requireField(html.includes('16 workflows, 8 workplaces') && html.includes('Independent subtasks') &&
    html.includes('Agent and embodied mode success rates by model') && html.includes('redesign/redesign.js') &&
    /data-rank="long"\s+aria-pressed="true">Workflows/.test(html), 'ranking and pilot scope');
  const js = script.replace(/\s+/g, ' ');
  requireField(js.includes("[sub, long, embodied] = await Promise.all(['models.json', 'long-horizon.json', 'embodied.json']") &&
    js.includes('model.embodiedRate = embodied.workflowRateByModel?.[model.id]') &&
    js.includes("Number(value.toFixed(2)) + '%'") && js.includes('rate: entry.rate,') &&
    js.includes('cost: entry.cost, tokens: entry.tokens, wall: entry.meanMinutes, sim: entry.meanSimMinutes,') &&
    js.includes("metric.key === 'tokens'") && js.includes("'M', ''") &&
    js.includes("metric.key === 'cost'") && js.includes("show: value => '$' + value.toFixed(2)") &&
    js.includes("value / 60).toFixed(1) + ' h'") && js.includes("value.toFixed(1) + ' min'") &&
    js.includes("const CHART_SCOPE = 'sub'") && js.includes('Estimated mean cost per subtask · USD, log scale') &&
    js.includes('model.long = readScope(long.find(') && js.includes('model.sub = readScope(sub.find(') &&
    js.includes('Reported by ${covered} of ${data.n} runs'), 'published units and data sources');
  return projectRobotsLastExam(parse(long, 'workflows'), parse(sub, 'subtasks'), parse(embodied, 'embodied'), resolve, retrieved);
}

const board: Leaderboard = {
  benchmark, url: page, feed,
  terms: 'The authors publish three public JSON files alongside the Robots’ Last Exam leaderboard.',
  headline: 'The board ranks models by agent-mode success on 16 complete workflows in eight workplaces. The authors report independent subtasks and embodied workflows separately.',
  costPer: 'task',
  parts: {
    subtaskSuccess: { name: 'Independent subtasks', unit: '%', better: 'higher', note: 'Each stage starts on its own in agent mode.' },
  },
  stats: {
    cost: { name: 'Estimated cost per workflow', unit: 'usd', better: 'lower', note: 'The authors estimate costs from API prices. Gemini 4 Carbon uses a list-price estimate from recorded SDK tokens.' },
    workflowTokens: { name: 'Tokens per workflow', unit: 'millions' },
    workflowMinutes: { name: 'Wall time per workflow', unit: 'minutes', better: 'lower', note: 'Gemini 4 Carbon combines six terminal reports and two last observed clocks.' },
    workflowSimMinutes: { name: 'Simulation time per workflow', unit: 'minutes', better: 'lower' },
    workflowCount: { name: 'Complete workflows attempted', unit: 'count' },
    costReports: { name: 'Workflows reporting cost', unit: 'count', note: 'Counts reflect reporting coverage. The board can publish an estimate even with no reports.' },
    tokenReports: { name: 'Workflows reporting tokens', unit: 'count' },
    wallReports: { name: 'Workflows reporting wall time', unit: 'count' },
    simReports: { name: 'Workflows reporting simulation time', unit: 'count' },
    recordedSdkTokens: { name: 'Recorded SDK tokens', unit: 'tokens', note: 'The recorded total for Gemini 4 Carbon covers eight runs.' },
    subtaskCost: { name: 'Estimated cost per subtask', unit: 'usd', better: 'lower' },
    subtaskTokens: { name: 'Tokens per subtask', unit: 'millions' },
    subtaskMinutes: { name: 'Wall time per subtask', unit: 'minutes', better: 'lower' },
    subtaskSimMinutes: { name: 'Simulation time per subtask', unit: 'minutes', better: 'lower' },
  },
  chart: {
    title: 'Subtask success vs cost',
    x: { key: 'subtaskCost', label: 'Estimated mean cost per subtask', unit: '$', better: 'lower', log: true },
    y: { key: 'subtaskSuccess', label: 'Subtask success', unit: '%', better: 'higher' },
    note: 'Both axes use independent subtasks in agent mode.',
  },
  async fetchWithTables(resolve, retrieved) {
    const snapshot = await readBoard(resolve, retrieved);
    retainCoverage(snapshot.rows, resolve);
    return snapshot;
  },
  async fetch() {
    return (await readBoard(() => undefined, '')).rows;
  },
};
export default board;
