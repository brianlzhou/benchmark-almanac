// RAC-Nav publishes results by route set, task, crowd and execution mode.
// No file gives one RAC-SR@80 for the entire benchmark. Keep each table
// separate, including the interface comparison with per-episode costs.
import { fetchText } from '../util.ts';
import type { MeasureColumn, MeasureRow, MeasureTable, MeasureTables } from '../../../src/lib/measure-tables.ts';

const root = 'https://rac-nav.github.io/assets/data/';
export const boardSource = root + 'board.json';
export const interfaceSource = root + 'interfaces.json';
const tasks = { pg: 'PointGoal', vln: 'VLN' };
const levels = { static: 'Static', moderate: 'Moderate', high: 'High' };
type Task = keyof typeof tasks;
type Level = keyof typeof levels;
type Data = Record<string, unknown>;

const score = (name: string, definition: string): MeasureColumn => ({
  name,
  definition,
  unit: '%',
  better: 'higher',
  kind: 'score',
});
const stat = (
  name: string,
  definition: string,
  unit: string,
  better: 'lower' | null = 'lower',
): MeasureColumn => ({ name, definition, unit, better, kind: 'stat' });
const success = score('SR', 'Share of episodes in which the robot arrived.');
const safe = score(
  'SafeSR',
  'Share of episodes in which the robot arrived without initiating pedestrian contact.',
);
const dcr = score('DCR', 'Share of distance on permitted ground, as the JSON file reports it.');
const rac = score(
  'RAC-SR@80',
  'Share of safe arrivals with at least 80% of travel on permitted ground, relative to all episodes.',
);
const contacts = stat('Ped.', 'Mean pedestrian contacts per episode.', 'count');
const standard = [rac, success, safe, dcr, contacts];
const full = [
  ...standard,
  score('RC', 'Route completion.'),
  score('SPL', 'Success weighted by path length.'),
  stat('Latency', 'Median model latency.', 'seconds'),
];
const timed = [
  ...standard,
  stat('Wait', 'Share of real time spent waiting.', '%'),
  ...standard.map((c) => ({
    ...c,
    name: 'Paused ' + c.name,
    definition: 'The simulation pauses during inference. ' + c.definition,
  })),
];
const controls = [success, safe, dcr, contacts];
const usage = [
  success,
  safe,
  dcr,
  stat('Tokens', 'Total tokens per episode in thousands.', 'thousands', null),
  stat('Model time', 'Median cumulative model time per episode.', 'minutes'),
  stat('Cost', 'Mean API cost per episode in US dollars at list prices.', 'usd'),
];

function requireField(ok: unknown): asserts ok {
  if (!ok) throw new Error('Review RAC-NavBench schema, scope or coverage');
}
function objects(raw: string): Data[] {
  requireField(raw.length > 0 && raw.length < 500000);
  let rows: unknown;
  try {
    rows = JSON.parse(raw);
  } catch {
    // Keep an error page or a truncated payload out of sync logs.
    throw new Error('Invalid RAC-NavBench JSON');
  }
  requireField(
    Array.isArray(rows) &&
      rows.length > 0 &&
      rows.every((r) => r !== null && typeof r === 'object' && !Array.isArray(r)),
  );
  return rows;
}
function keys(data: Data, expected: string[]) {
  requireField(Object.keys(data).length === expected.length && expected.every((k) => Object.hasOwn(data, k)));
}
function value(v: unknown, max = 100): number {
  requireField(typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max);
  return v;
}
function displayed(v: unknown, max = 100) {
  requireField(typeof v === 'string' && /^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(v));
  return value(Number(v), max);
}
function text(v: unknown): string {
  requireField(
    typeof v === 'string' && v.length > 0 && v.length < 80 && v === v.trim() && !/[<>\x00-\x1f]/.test(v),
  );
  return v;
}
const metrics = ['sr', 'safe', 'dcr', 'ped'];
function rates(r: Data, guard = false): number[] {
  const sr = value(r.sr),
    safe = value(r.safe);
  requireField(safe <= sr);
  const common = [sr, safe, value(r.dcr), value(r.ped, Infinity)];
  if (guard) return common;
  const rac = value(r.rac);
  requireField(rac <= safe);
  return [rac, ...common];
}
function boardValues(r: Data): number[] {
  const extra = r.mode === 'full' ? ['rc', 'spl', 'latency'] : r.mode === 'real' ? ['wait', 'paused'] : [];
  keys(r, [
    'mode',
    'task',
    'level',
    'name',
    'group',
    ...metrics,
    ...(r.mode === 'guard' ? [] : ['rac']),
    ...extra,
  ]);
  const v = rates(r, r.mode === 'guard');
  if (r.mode === 'full') v.push(value(r.rc), value(r.spl), value(r.latency, Infinity));
  if (r.mode === 'real') {
    requireField(typeof r.paused === 'object' && r.paused !== null && !Array.isArray(r.paused));
    const p = r.paused as Data;
    keys(p, [...metrics, 'rac']);
    v.push(value(r.wait), ...rates(p));
  }
  return v;
}
const sortRows = (a: MeasureRow, b: MeasureRow) =>
  a.label.localeCompare(b.label, 'en') || (a.setting ?? '').localeCompare(b.setting ?? '', 'en');
export function racNavTables(board: string, interfaces: string, retrieved: string): MeasureTables {
  const tables: MeasureTable[] = [];
  const groups = new Map<string, MeasureRow[]>();
  const seen = new Set<string>();
  const sourceRows = objects(board);
  let reference = 0;
  for (const r of sourceRows) {
    const { mode, task, level, group } = r;
    const name = text(r.name);
    const values = boardValues(r);
    requireField(
      (task === 'pg' || task === 'vln') &&
        (level === 'moderate' || (mode === 'paired' && (level === 'static' || level === 'high'))),
    );
    requireField(mode === 'paired' || mode === 'full' || mode === 'real' || (mode === 'guard' && task === 'pg'));
    if (mode === 'guard') requireField(group === 'Standalone' || group === 'Oracle 10 m');
    else
      requireField(
        group === 'Policy' || group === 'Open VLM' || group === 'Frontier LLM' || group === 'Reference',
      );
    const key = [mode, task, level].join('-');
    const ident = JSON.stringify([key, name, mode === 'guard' ? group : '']);
    requireField(!seen.has(ident));
    seen.add(ident);
    const isReference = group === 'Reference';
    requireField(isReference === (name === 'Oracle + FLUX' || name === 'Human teleoperation'));
    if (isReference || group === 'Oracle 10 m') {
      reference++;
      continue;
    }
    const rows = groups.get(key) ?? [];
    rows.push({
      label: name,
      setting: text(group),
      ...(name === 'RynnBrain 1.1-9B' && group === 'Open VLM' ? { model: 'rynnbrain-1-1-9b' } : {}),
      ...(name === 'Qwen3.8-27B' && group === 'Open VLM' ? { model: 'qwen-3-8-27b' } : {}),
      values,
    });
    groups.set(key, rows);
  }
  requireField(reference === 17 && groups.size === 11);
  function append(mode: 'paired' | 'full' | 'real' | 'guard', task: Task, level: Level, min: number) {
    const key = [mode, task, level].join('-');
    const rows = groups.get(key);
    requireField(rows && rows.length >= min);
    const setup =
      mode === 'full'
        ? 'Full 269'
        : mode === 'real'
          ? 'Paired-32 real time'
          : mode === 'guard'
            ? 'Paired-32 guard comparison'
            : 'Paired-32';
    const condition =
      mode === 'guard'
        ? 'The paper compares standalone policies with and without Guard. It supplies no RAC-SR@80 for these rows.'
        : mode === 'real'
          ? 'The first six measures use real time. The other five pause the simulation during inference.'
          : mode === 'full'
            ? 'Each system runs the full route set for this task at Moderate density.'
            : 'Each system runs one route per scene. The simulation pauses during inference.';
    tables.push({
      key,
      title: setup + ' · ' + tasks[task] + ' · ' + levels[level],
      source: boardSource,
      locator: 'board.json ' + mode + ' / ' + task + ' / ' + level,
      retrieved,
      condition,
      ...(mode === 'paired'
        ? { note: 'The board hides DCR when SR is zero. These values follow the public JSON and CSV export.' }
        : {}),
      columns: mode === 'full' ? full : mode === 'real' ? timed : mode === 'guard' ? controls : standard,
      rows: rows.sort(sortRows),
    });
  }
  const models = ['GPT-6.2 Astra', 'GPT-6.2 Sol', 'Claude Fable 5.2', 'Claude Opus 5.5'];
  const api = objects(interfaces);
  requireField(api.length === 2 * models.length);
  for (const task of Object.keys(tasks) as Task[]) {
    for (const level of Object.keys(levels) as Level[]) append('paired', task, level, task === 'pg' ? 19 : 18);
    append('full', task, 'moderate', task === 'pg' ? 15 : 14);
    append('real', task, 'moderate', 4);
    if (task === 'pg') append('guard', task, 'moderate', 8);
    const rows: MeasureRow[] = [];
    const suffix = ['SR_pct', 'SafeSR_pct', 'DCR_pct', 'tokens_k', 'time_min', 'cost_usd'];
    for (const r of api) {
      keys(r, ['group', 'setting', 'model', ...Object.keys(tasks).flatMap((t) => suffix.map((s) => t + '_' + s))]);
      const label = text(r.model),
        setting = text(r.setting);
      requireField(
        r.group === 'Frontier LLMs (Agentic Harness)' &&
          models.includes(label) &&
          (setting === 'Discrete' || setting === '+ FLUX'),
      );
      requireField(!rows.some((x) => x.label === label && x.setting === setting));
      const values = suffix.map((s, i) => displayed(r[task + '_' + s], i < 3 ? 100 : Infinity));
      requireField(values[1] <= values[0]);
      if (setting === '+ FLUX') {
        const paired = groups.get('paired-' + task + '-moderate')?.find((v) => v.label === label + ' + FLUX');
        requireField(paired && values.slice(0, 3).every((x, i) => x === paired.values[i + 1]));
      }
      rows.push({ label, setting, values });
    }
    tables.push({
      key: 'interfaces-' + task,
      title: 'Paired-32 interfaces · ' + tasks[task] + ' · Moderate',
      source: interfaceSource,
      locator: 'interfaces.json ' + task + ' columns, paper Table 3',
      condition:
        'The same agents use direct actions or FLUX waypoints. The paper reports resource use per episode.',
      retrieved,
      columns: usage,
      rows: rows.sort(sortRows),
    });
  }
  return { 'rac-navbench': tables };
}
export async function fetchRacNavTables(retrieved: string): Promise<MeasureTables> {
  const read = (url: string) => fetchText(url, { redirect: 'error', credentials: 'omit' }, 1, 15000);
  return racNavTables(await read(boardSource), await read(interfaceSource), retrieved);
}
