import type { Leaderboard, LeaderboardRow, BoardPart } from './types.ts';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchJson } from '../lib/util.ts';

const root = 'https://racingemperor.github.io/LIBERO-Pro2.0/';
const feed = root + 'data/results.json';
const modes = ['static', 'dynamic'] as const;
const categories = ['condition', 'environment', 'observation', 'execution', 'robot', 'language'];
// The public task IDs are zero-based. Use the source IDs so a reader can open the same rollout.
const suites: [string, string, number[]][] = [
  ['libero_spatial', 'Spatial', [0, 8]], ['libero_object', 'Object', [1, 8]],
  ['libero_goal', 'Goal', [3, 6]], ['libero_10', 'Long', [5, 8]],
];
const tasks = suites.flatMap(([suite, name, ids]) => ids.map(id => ({ id: suite + '-' + id, name: name + ' ' + id })));
const absent = new Set(['libero_spatial-0/S04', 'libero_spatial-8/S04', 'libero_goal-3/S05', 'libero_10-8/S04', 'libero_10-8/D06']);
type Mode = typeof modes[number];
type Summary = { average: number; categories: Record<string, number> };
type Cell = { suite: string; direction: string; rate: number };
type Evaluation = {
  evaluatedAt: string; plannedTrials: number; validTrials: number; invalidTrials: number; videoCount: number;
  exclusions: { task: string; direction: string; plannedTrials: number; validTrials: number }[];
  independentlyRetested?: boolean;
};
interface Entry {
  name: string; id: string; granularity: string;
  scores: { overall: number; base: number | null; baseSuites: Record<string, number | null> } & Record<Mode, Summary & { cells: number }>;
  cells: Cell[];
  taskRates: { task: string; direction: string; rate: number }[];
  reportedScores?: { base: number } & Record<Mode, Summary & { delta: number }>;
  evaluation?: Evaluation;
  baseEvaluation?: { evaluatedAt: string; rate: number; taskCount: number; trialsPerTask: number };
}
interface Feed { metric: string; aggregation: string; models: Entry[] }
interface Catalogue {
  categories: ({ id: string; name: string } & Record<Mode, string[]>)[];
  perturbations: { id: string; name: string; category: string; mode: Mode }[];
}
type Profiles = Record<string, { team: string }>;
const title = (s: string) => s[0].toUpperCase() + s.slice(1);
function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('LIBERO-Pro2.0 changed ' + field);
}
function pct(rate: number) {
  check(Number.isFinite(rate) && rate >= 0 && rate <= 1, 'success rate');
  return rate * 100;
}
const mean = (cells: Cell[]) => cells.reduce((n, cell) => n + cell.rate, 0) / cells.length;
const matches = (a: number, b: number) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-10;
const score = (name: string, definition: string): MeasureColumn => ({ name, definition, unit: '%', better: 'higher', kind: 'score' });
const required = [
  'lingbot-va', 'molmoact2', 'cosmos-policy', 'pi0-5', 'xvla', 'fastwam', 'gr00t-n1-7', 'openvla-oft-m',
  'openvla-oft', 'openvla-oft-plus', 'anchor-align', 'openvla-oft-w', 'ript-vla', 'pi0', 'openvla', 'nora',
  'univla', 'pi0-fast', 'worldvla', 'cloudrobo-wm', 'simvla', 'paravla', 'noe-0-preview', 'gcwm-tcam', 'fi-1-preview',
];
// Losing task detail or the original paper run can leave the headline unchanged.
const suiteOnly = new Set(['lingbot-va', 'molmoact2', 'cosmos-policy', 'pi0-5', 'xvla', 'fastwam', 'gr00t-n1-7', 'openvla-oft', 'anchor-align']);
const originalTasks = new Set(['openvla-oft-m', 'openvla-oft-plus', 'openvla-oft-w', 'ript-vla', 'pi0', 'openvla', 'univla', 'pi0-fast']);
const shiftGroups = {
  static: ['01 02 03 04 05 07 08 09', '06 10 11 12 13 14 22', '15 16 19', '20', '17 18', '21'],
  dynamic: ['01 02 03 04 05 06', '07 08 09', '10 11 12 13', '14 15 16', '17 18 19', '20'],
};
const shifts = (mode: Mode, group: number) => shiftGroups[mode][group].split(' ').map(n => (mode === 'static' ? 'S' : 'D') + n);
const directions = modes.flatMap(mode => categories.flatMap((_, i) => shifts(mode, i)));
const parts: Record<string, string | BoardPart> = { static: 'Static shifts', dynamic: 'Dynamic shifts' };
for (const kind of ['overall', ...modes]) {
  for (const category of categories) parts[kind + title(category)] = { name: title(category), group: title(kind) };
}
const entryName = (m: Entry) => m.id === 'openvla-oft-plus' ? 'OpenVLA-OFT+ [separate Plus policy]' : m.name;

function counts(m: Entry, metrics: Record<string, number>) {
  const e = m.evaluation, base = m.baseEvaluation;
  if (!e && !base) {
    check(!['pi0', 'simvla', 'paravla', 'noe-0-preview', 'gcwm-tcam', 'fi-1-preview'].includes(m.id), 'missing dated evaluation');
    if (m.granularity === 'task') for (const c of m.cells) {
      const group = m.taskRates.filter(t => t.task.startsWith(c.suite + '-') && t.direction === c.direction);
      check(matches(group.reduce((sum, t) => sum + t.rate, 0) / group.length, c.rate), 'original task rates');
    }
    return;
  }
  check(e && base && base.evaluatedAt === e.evaluatedAt && /^\d{4}-\d\d-\d\d$/.test(e.evaluatedAt) &&
    new Date(e.evaluatedAt).toISOString().slice(0, 10) === e.evaluatedAt, 'evaluation date');
  const n = base.trialsPerTask;
  check(base.taskCount === 8 && Number.isSafeInteger(n) && n > 0 && e.plannedTrials === n * 339 &&
    Number.isSafeInteger(e.validTrials) && e.validTrials > 0 && Number.isSafeInteger(e.invalidTrials) &&
    e.invalidTrials >= 0 && e.validTrials + e.invalidTrials === e.plannedTrials &&
    Number.isSafeInteger(e.videoCount) && e.videoCount >= 0, 'trial counts');
  check(e.independentlyRetested === undefined || typeof e.independentlyRetested === 'boolean', 'retest status');
  if (m.id === 'noe-0-preview' || m.id === 'fi-1-preview') {
    check(e.independentlyRetested !== undefined, 'missing retest status');
  }
  const exceptions = new Map<string, number>();
  for (const x of e.exclusions) {
    const key = x.task + '/' + x.direction;
    check(!exceptions.has(key) && x.plannedTrials === n && Number.isInteger(x.validTrials) &&
      x.validTrials > 0 && x.validTrials < n && m.taskRates.some(t => t.task === x.task && t.direction === x.direction), 'excluded trials');
    exceptions.set(key, x.validTrials);
  }
  check([...exceptions.values()].reduce((s, valid) => s + n - valid, 0) === e.invalidTrials, 'exclusion total');
  // Some pairs have only 29 valid trials in one task. The source pools counts across tasks within each cell.
  for (const cell of m.cells) {
    let valid = 0, passed = 0;
    for (const t of m.taskRates.filter(t => t.task.startsWith(cell.suite + '-') && t.direction === cell.direction)) {
      const attempts = exceptions.get(t.task + '/' + t.direction) ?? n;
      check(matches(t.rate * attempts, Math.round(t.rate * attempts)), 'task denominator');
      valid += attempts;
      passed += t.rate * attempts;
    }
    check(matches(passed / valid, cell.rate), 'pooled trial rate');
  }
  Object.assign(metrics, { planned: e.plannedTrials, valid: e.validTrials, excluded: e.invalidTrials, videos: e.videoCount, perTask: n });
}

function readModel(m: Entry, team: string, resolve: (name: string) => string | undefined) {
  const { cells, scores, evaluation, reportedScores } = m;
  check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(m.id) && m.name?.trim() && team?.trim(), 'model identity');
  // The shared catalog aliases OFT+ to OFT. This board lists two distinct policies.
  check((m.id === 'openvla-oft-plus') === (m.name === 'OpenVLA-OFT+'), 'OFT+ identity');
  const model = entryName(m);
  const registered = m.id === 'openvla-oft-plus' ? undefined : resolve(model);
  const label = { label: m.name, ...(registered && { model: registered }) };
  const suiteValues = new Map(cells.map(c => [c.suite + '/' + c.direction, pct(c.rate)]));
  const taskValues = new Map(m.taskRates.map(t => [t.task + '/' + t.direction, pct(t.rate)]));
  check(cells.length === 167 && suiteValues.size === cells.length && taskValues.size === m.taskRates.length, 'coverage or duplicate cell');
  const hasTasks = m.granularity === 'task';
  check(hasTasks || (m.granularity === 'suite' && !taskValues.size), 'task scope');
  check(!required.includes(m.id) || suiteOnly.has(m.id) || hasTasks, 'missing task detail');
  check(!(suiteOnly.has(m.id) || originalTasks.has(m.id)) || reportedScores, 'missing paper scores');
  const withBase = taskValues.size === 339;
  check(m.id !== 'fi-1-preview' || withBase, 'missing baseline tasks');
  check(!hasTasks || taskValues.size === 331 || withBase, 'task count');
  const metrics: Record<string, number> = {};
  for (const id of [...directions, 'BASE']) {
    if (id !== 'BASE') {
      const selected = cells.filter(c => c.direction === id);
      for (const [suite] of suites) {
        const expected = !(suite === 'libero_spatial' && id === 'S04');
        check(suiteValues.has(suite + '/' + id) === expected, 'suite ' + id);
      }
      // The publisher's perturbation table uses the mean of applicable suite rates.
      metrics[id] = pct(mean(selected));
    }
    for (const t of tasks) {
      const key = t.id + '/' + id;
      check(taskValues.has(key) === (hasTasks && (id === 'BASE' ? withBase : !absent.has(key))), 'task ' + key);
    }
  }
  check(matches(scores.overall, mean(cells)), 'overall weighting');
  const base = m.baseEvaluation?.rate ?? reportedScores?.base ?? scores.base;
  check(base != null && (!m.baseEvaluation || (scores.base !== null && matches(scores.base, m.baseEvaluation.rate))), 'base score');
  metrics.base = pct(base);
  metrics.overallDelta = (scores.overall - base) * 100;
  // Follow assets/scores.js. A dated evaluation supersedes the frozen paper summary.
  for (const mode of modes) {
    const live = scores[mode];
    const group = cells.filter(c => c.direction[0] === title(mode)[0]);
    check(group.length === live.cells && matches(live.average, mean(group)), mode + ' average');
    const published = !evaluation ? reportedScores?.[mode] : undefined;
    const selected = published ?? live;
    metrics[mode] = pct(selected.average);
    const delta = published ? published.delta : selected.average - base;
    check(Number.isFinite(delta) && Math.abs(delta) <= 1, mode + ' change');
    metrics[mode + 'Delta'] = delta * 100;
    for (const [i, category] of categories.entries()) {
      const subset = group.filter(c => shifts(mode, i).includes(c.direction));
      check(matches(live.categories[category], mean(subset)), mode + ' ' + category);
      metrics[mode + title(category)] = pct(selected.categories[category]);
    }
  }
  // The site weights the two modes by their actual cells, not by averaging two averages.
  for (const [i, category] of categories.entries()) {
    const ids = modes.flatMap(mode => shifts(mode, i));
    metrics['overall' + title(category)] = pct(mean(cells.filter(c => ids.includes(c.direction))));
  }
  const baseValues = suites.map(([id]) => {
    const n = scores.baseSuites[id];
    return n === null ? null : pct(n);
  });
  check(baseValues.every(x => x !== null) || (m.id === 'molmoact2' && baseValues.every(x => x === null)), 'unperturbed suites');
  if (baseValues.every(x => x !== null)) {
    check(scores.base !== null && matches(scores.base, baseValues.reduce((a, b) => a + b, 0) / 400), 'unperturbed average');
    if (withBase) for (const [i, [suite]] of suites.entries()) {
      const raw = m.taskRates.filter(t => t.direction === 'BASE' && t.task.startsWith(suite + '-'));
      check(matches(baseValues[i], raw.reduce((sum, t) => sum + t.rate, 0) * 100 / raw.length), 'baseline task rates');
    }
  }
  counts(m, metrics);
  const row: LeaderboardRow = {
    model, score: pct(scores.overall), metrics, preserveSourceNumbers: true, submitter: team,
    link: root + 'model.html?id=' + m.id,
    ...(evaluation && { date: evaluation.evaluatedAt }),
    ...(evaluation?.independentlyRetested === false && { setting: 'Independent retest pending' }),
  };
  return { row, label, baseValues, taskValues, suiteValues, reportedScores };
}

export function readLiberoPro2(input: Feed, catalog: Catalogue, profiles: Profiles, resolve: (name: string) => string | undefined, retrieved: string) {
  const models = input.models;
  check(input.metric === 'Success rate' && input.aggregation === 'Mean of available suite × perturbation success rates, including S22. Pool task counts within each suite × perturbation before averaging. Missing values are excluded, never zero-filled.', 'scoring method');
  check(Array.isArray(models) && required.every(id => models.some(m => m.id === id)) &&
    new Set(models.map(m => m.id)).size === models.length && new Set(models.map(m => m.name)).size === models.length, 'model coverage');
  const names = new Map(catalog.perturbations.map(p => [p.id, p]));
  check(names.size === 42 && catalog.perturbations.length === 42 && catalog.categories.length === 6, 'catalog');
  for (const [i, category] of categories.entries()) {
    const c = catalog.categories.find(x => x.id === category);
    for (const mode of modes) {
      check(c && c[mode].join() === shifts(mode, i).join(), 'category ' + category);
      for (const id of c[mode]) {
        const p = names.get(id);
        check(p?.category === category && p.mode === mode && p.name.trim(), 'perturbation ' + id);
        parts[id] = { name: id + ' · ' + p.name, group: title(mode) + ' perturbations' };
      }
    }
  }
  const runs = models.map(m => readModel(m, profiles[m.id]?.team, resolve));
  const tables: MeasureTable[] = [];
  const source = { source: feed, retrieved, displayDecimals: 1 };
  const cols = [
    ...suites.map(([, name]) => score(name, 'Success rate across applicable tasks in the ' + name + ' suite.')),
    ...tasks.map(t => score(t.name, 'Success rate on task ' + t.id + '. The project numbers tasks from zero.')),
  ];
  const taskCells = (m: typeof runs[number], id: string) => tasks.map(t => m.taskValues.get(t.id + '/' + id) ?? null);
  tables.push({
    ...source, key: 'unperturbed', title: 'Unperturbed suites and tasks', locator: 'Base suites and BASE task results',
    condition: 'Base is the published baseline before any change to the task. The next four columns cover suites. Numbered columns cover individual tasks.',
    note: 'MolmoAct2 reports only an overall baseline. The project does not give its separate suite results.',
    columns: [score('Base', 'Unperturbed success on the current leaderboard.'), ...cols],
    rows: runs.map(m => ({ ...m.label, values: [m.row.metrics!.base, ...m.baseValues, ...taskCells(m, 'BASE')] })),
  });
  for (const mode of modes) {
    const rows: MeasureRow[] = [];
    for (const m of runs) {
      if (!m.reportedScores) continue;
      const report = m.reportedScores[mode];
      // Published averages, baselines and changes can round independently to 0.1 percentage points.
      check(Number.isFinite(report.delta) && Math.abs(report.delta) <= 1 &&
        Math.abs(report.average - m.reportedScores.base - report.delta) <= 0.001000001, 'paper delta');
      rows.push({ ...m.label, values: [pct(m.reportedScores.base), pct(report.average), 100 * report.delta, ...categories.map(k => pct(report.categories[k]))] });
    }
    check(rows.length >= 17, 'paper comparisons');
    tables.push({
      ...source, key: 'paper-' + mode, title: 'Original paper · ' + mode + ' shifts', locator: 'Reported paper scores, ' + mode + ' setting',
      condition: 'The paper summarizes its original runs. The live board uses a later evaluation of π0 from November 21, 2026.',
      note: 'Change is the difference from the original baseline, in percentage points. The paper reports some values at lower precision.',
      columns: [score('Base', 'Success without perturbations.'), score('Average', 'Success across ' + mode + ' perturbations.'),
        { name: 'Change', definition: 'Difference from the baseline as reported by the authors.', unit: 'points', better: null, kind: 'stat' },
        ...categories.map(k => score(title(k), 'Success under ' + mode + ' changes in the ' + k + ' category.'))],
      rows,
    });
  }
  for (const mode of modes) for (const [i, category] of categories.entries()) {
    const ids = shifts(mode, i);
    const rows = ids.flatMap(id => runs.map(m => ({
      ...m.label, setting: id + ' · ' + names.get(id)!.name,
      values: [...suites.map(([s]) => m.suiteValues.get(s + '/' + id) ?? null), ...taskCells(m, id)],
    })));
    const included = cols.map((_, j) => j).filter(j => rows.some(r => r.values[j] !== null));
    tables.push({
      ...source, key: mode + '-' + category, title: title(mode) + ' shifts · ' + category,
      locator: 'Suite and task results for ' + ids.join(', '),
      condition: 'Compare one perturbation at a time. Each suite score pools the applicable trials. The numbered columns show individual tasks.',
      note: 'Some policies report only suite results. A task can also be absent when a perturbation does not apply.',
      columns: included.map(j => cols[j]), rows: rows.map(r => ({ ...r, values: included.map(j => r.values[j]) })),
    });
  }
  return { rows: runs.map(m => m.row), tables: { 'libero-pro2': tables } };
}

async function read(resolve: (name: string) => string | undefined, retrieved: string) {
  const input = await fetchJson<Feed>(feed);
  const catalog = await fetchJson<Catalogue>(root + 'data/catalogue.json');
  const profiles = await fetchJson<Profiles>(root + 'data/model-profiles.json');
  return readLiberoPro2(input, catalog, profiles, resolve, retrieved);
}

const board: Leaderboard = {
  benchmark: 'libero-pro2',
  url: root + 'leaderboard.html',
  feed,
  terms: 'Public aggregate JSON from the project leaderboard. The host returns 404 for robots.txt. The project pages link no separate usage terms.',
  headline: 'The authors average 167 applicable suite and perturbation combinations. The project marks entries that still await an independent retest.',
  parts, partsFromFeed: true,
  stats: {
    base: { name: 'Unperturbed success', unit: '%', better: 'higher' },
    overallDelta: { name: 'Overall change from baseline', unit: 'score', note: 'Difference in percentage points.', better: 'higher' },
    staticDelta: { name: 'Static change from baseline', unit: 'score', note: 'Difference in percentage points.', better: 'higher' },
    dynamicDelta: { name: 'Dynamic change from baseline', unit: 'score', note: 'Difference in percentage points.', better: 'higher' },
    planned: { name: 'Planned trials', unit: 'count', note: 'Across the baseline and perturbations.' },
    valid: { name: 'Valid trials', unit: 'count', note: 'Across the baseline and perturbations.' },
    excluded: { name: 'Excluded trials', unit: 'count', note: 'Trials the authors excluded from the evaluation.' },
    videos: { name: 'Evaluation videos', unit: 'count' },
    perTask: { name: 'Baseline trials per task', unit: 'count' },
  },
  aliases: { 'π0.5': 'pi0-5', 'π0': 'pi0', 'π0-FAST': 'pi0-fast', xvla: 'x-vla' },
  async fetch() { return (await read(() => undefined, '')).rows; },
  fetchWithTables: read,
};
export default board;
