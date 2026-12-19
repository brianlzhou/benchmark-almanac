// The server-rendered table is only the current selection. The same page includes
// results keyed by the two endpoints of each task window, in UTC milliseconds.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureColumn, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { jsonAt, nextFlight } from '../html.ts';
import { fetchText } from '../util.ts';

const url = 'https://swe-rebench.com/leaderboard';
const languages = { go: 'Go', java: 'Java', python: 'Python', rust: 'Rust', typescript: 'TypeScript' };
const tracks = { all: 'All languages', ...languages };
const windows = {
  'swe-rebench': {
    start: '2026-05-15', end: '2026-07-01', label: 'May–June 2026', count: 111,
    signature: '3d6a02796e42b22c', minimum: 17,
  },
  'swe-rebench-2026-12': {
    start: '2026-07-01', end: '2026-11-01', label: 'July–October 2026', count: 100,
    signature: '8a247dc8777e3061', minimum: 10,
  },
};
type Id = keyof typeof windows;
type Stats = {
  resolvedRate: number; sem: number; passN: number;
  instanceCosts: number; totalTokenUsage: number; cachedTokenPercentage: number;
};
interface Item {
  modelId: string;
  modelName: string;
  release: { timestamp: number; date: string };
  meta: { developer: string; instance_type: string };
  taskRangeTimestamp: { from: number; to: number };
  agentVersion: string;
  rangeStats: Record<string, Record<string, Stats>>;
}
interface Page {
  problems: { problem: string; timestamp: number; language: string }[];
  items: Item[];
  dates: { dates: number[] };
}
type Resolve = (name: string) => string | undefined;
const conflict = 'The December notes say Pass@3. The table header says Pass@5. The source calls the field passN.';
const note = (id: Id) => id === 'swe-rebench'
  ? 'The previous table used Pass@5. Its 111 issues differ from the December release.'
  : 'Each model ran three times. ' + conflict;

function columns(id: Id): MeasureColumn[] {
  return [
    { name: 'Resolved', definition: 'Mean share of problems resolved across runs.', kind: 'score', unit: '%', better: 'higher' },
    { name: 'Standard error', definition: 'Standard error of the resolved rate in percentage points.', kind: 'stat', unit: 'pp', better: null },
    { name: id === 'swe-rebench' ? 'Pass@5' : 'Pass rate across runs', definition: 'Share of problems solved in at least one run.', kind: 'score', unit: '%', better: 'higher' },
    { name: 'Cost', definition: 'Mean cost per problem in US dollars.', kind: 'stat', unit: 'USD', better: 'lower' },
    { name: 'Tokens', definition: 'Total token use per problem, including input and cached tokens.', kind: 'stat', unit: 'tokens', better: 'lower' },
    { name: 'Cached', definition: 'Share of tokens the service reports as cached.', kind: 'stat', unit: '%', better: null },
  ];
}

function checked(s: Stats | undefined, model: string): number[] {
  if (!s || ![s.resolvedRate, s.sem, s.passN, s.instanceCosts, s.totalTokenUsage, s.cachedTokenPercentage].every(Number.isFinite) ||
      s.resolvedRate < 0 || s.passN > 100 || s.resolvedRate > s.passN + 1e-9 || s.sem < 0 ||
      s.instanceCosts < 0 || s.totalTokenUsage <= 0 || s.cachedTokenPercentage < 0 || s.cachedTokenPercentage > 100)
    throw new Error('Invalid or incomplete SWE-rebench statistics for ' + model);
  return [s.resolvedRate, s.sem, s.passN, s.instanceCosts, s.totalTokenUsage, s.cachedTokenPercentage];
}

// The May–June window lists four agents under their own names. Cursor and
// Junie name the products here. The publisher does not specify a CLI for either.
const agents = new Map<string, {
  developer: string; date: string; link: { harnessId: string } | { productId: string };
}>([
  ['Claude Code', { developer: 'anthropic', date: '2025-11-24', link: { harnessId: 'claude-code' } }],
  ['Codex', { developer: 'openai', date: '2025-12-18', link: { harnessId: 'codex' } }],
  ['Cursor', { developer: 'anysphere', date: '2026-03-19', link: { productId: 'cursor' } }],
  ['Junie', { developer: 'jetbrains', date: '2025-12-17', link: { productId: 'junie' } }],
]);

function participant(id: Id, item: Item) {
  if (id !== 'swe-rebench') return;
  const agent = agents.get(item.modelName);
  if (!agent && item.meta.instance_type === 'model') return;
  if (!agent || item.meta.instance_type !== 'agent' || item.meta.developer !== agent.developer ||
      item.release.date !== agent.date) throw new Error('Review SWE-rebench agent identity for ' + item.modelName);
  return agent.link;
}

function identity(item: Item) {
  const effort = item.modelName.match(/\s*\[([^\]]+)\]$/);
  let model = effort ? item.modelName.slice(0, effort.index).trim() : item.modelName;
  if (item.meta.instance_type === 'model' && item.meta.developer === 'anthropic' && !model.startsWith('Claude '))
    model = 'Claude ' + model;
  if (model === 'DeepSeek-V4.1 Flash') {
    if (item.release.date !== '2026-10-17' || item.meta.developer !== 'deepseek')
      throw new Error('Check the SWE-rebench DeepSeek checkpoint');
    model = 'DeepSeek-V4.1-Flash-1017';
  }
  return { model, setting: effort?.[1] };
}

export function sweWindow(html: string, id: Id, resolve: Resolve, retrieved: string) {
  const flight = nextFlight(html);
  const marker = '{"problems":[';
  const start = flight.indexOf(marker);
  if (start < 0 || start !== flight.lastIndexOf(marker)) throw new Error('Missing or duplicate SWE-rebench data');
  const { problems, items, dates } = jsonAt<Page>(flight, start);
  const w = windows[id], from = Date.parse(w.start), to = Date.parse(w.end);
  const december = id === 'swe-rebench-2026-12';
  if (!dates.dates.includes(from) || !dates.dates.includes(to)) throw new Error('Missing SWE-rebench window');
  // Compare the problem IDs, dates and languages so an equally sized replacement cannot change an edition.
  const tasks = problems.filter(p => p.timestamp >= from && p.timestamp < to);
  const signature = createHash('sha256').update(JSON.stringify(tasks.map(p => [p.problem, p.timestamp, p.language]).sort())).digest('hex');
  if (tasks.length !== w.count || !signature.startsWith(w.signature)) throw new Error('SWE-rebench task set changed');
  if (december && (!/\[2026-12-15\]:[\s\S]{0,700}Each model was run 3 times\./.test(flight) ||
      !flight.includes('87.0% Pass@3') || !html.includes('Pass@5')))
    throw new Error('Review the December SWE-rebench trial count');
  return sweRows(items, tasks, id, resolve, retrieved);
}

export function sweRows(items: Item[], tasks: Page['problems'], id: Id, resolve: Resolve, retrieved: string) {
  const w = windows[id], from = Date.parse(w.start), to = Date.parse(w.end), key = from + ':' + to;
  const december = id === 'swe-rebench-2026-12';
  const tables: MeasureTable[] = Object.entries(tracks).map(([track, label]) => ({
    key: 'window-' + w.start + '-' + track, title: w.label + ' · ' + label,
    source: url, locator: 'Leaderboard data, rangeStats.' + track + ', window ' + key + '.',
    retrieved, condition: 'The tools setting covers ' + (track === 'all' ? w.count : tasks.filter(p => p.language === track).length)
      + ' issues from ' + w.label + '. Values come from the underlying table data.',
    note: note(id), columns: columns(id), rows: [],
  }));
  const seen = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const item of items) {
    if (item.agentVersion !== 'tools') continue;
    const range = item.taskRangeTimestamp;
    if (!Number.isSafeInteger(range.from) || !Number.isSafeInteger(range.to) || range.from >= range.to)
      throw new Error('Invalid SWE-rebench task range');
    if (range.from > from || range.to < to) {
      if (item.rangeStats.all?.[key]) throw new Error('Inconsistent SWE-rebench task range');
      continue;
    }
    if (!item.modelName?.trim() || item.modelName !== item.modelName.trim() || seen.has(item.modelName) ||
        !['model', 'agent'].includes(item.meta.instance_type) || !item.meta.developer ||
        item.modelId !== item.modelName + '__tools' || !/^\d{4}-\d{2}-\d{2}$/.test(item.release.date) ||
        Date.parse(item.release.date) !== item.release.timestamp ||
        new Date(item.release.timestamp).toISOString().slice(0, 10) !== item.release.date)
      throw new Error('Ambiguous SWE-rebench release');
    seen.add(item.modelName);
    const reviewed = participant(id, item);
    const { model, setting } = identity(item);
    const link = item.meta.instance_type === 'model' ? resolve(model) : undefined;
    const metrics: Record<string, number> = {};
    for (const [i, track] of Object.keys(tracks).entries()) {
      const values = checked(item.rangeStats[track]?.[key], item.modelName);
      if (track !== 'all') metrics[track] = values[0];
      tables[i].rows.push({ label: item.modelName, setting: `Listed release ${item.release.date}`, ...(link && { model: link }), values, ...reviewed });
    }
    const all = item.rangeStats.all[key];
    // Preserve the published table precision on the board and the source values in each task table.
    metrics.totalTokens = all.totalTokenUsage;
    metrics.stderr = Number(all.sem.toFixed(2));
    metrics[december ? 'passN' : 'passAt5'] = Number(all.passN.toFixed(1));
    metrics.cached = all.cachedTokenPercentage;
    rows.push({ model, setting, score: Number(all.resolvedRate.toFixed(1)), cost: Number(all.instanceCosts.toFixed(2)),
      ...(december && { trials: 3 }), metrics });
  }
  if (rows.length < w.minimum) throw new Error('Incomplete SWE-rebench comparison');
  return { rows, tables: { [id]: tables } };
}

export function sweBoard(id: Id): Leaderboard {
  const w = windows[id];
  const load = async (resolve: Resolve, retrieved: string) => sweWindow(await fetchText(url), id, resolve, retrieved);
  return {
    benchmark: id, url, feed: url + ' (rangeStats, ' + w.label + ')',
    terms: 'Server-rendered public page. The site allows this path in robots.txt.',
    headlineFromFeed: true,
    headline: 'Mean resolved rate across ' + w.count + ' issues from ' + w.label + '. ' + note(id),
    parts: Object.fromEntries(Object.entries(languages).map(([k, name]) => [k, { name, group: 'Programming language' }])),
    stats: {
      ...(id === 'swe-rebench' ? { passAt5: { name: 'Pass@5', unit: '%', better: 'higher' as const } }
        : { passN: { name: 'Pass rate across runs', unit: '%', better: 'higher' as const, note: conflict } }),
      totalTokens: { name: 'Tokens per problem', unit: 'tokens', better: 'lower' },
      cached: { name: 'Cached tokens', unit: '%' },
      stderr: { name: 'Standard error', unit: '%', note: 'Standard error of the resolved rate across runs.' },
    },
    fetchWithTables: load,
    fetch: async () => (await load(() => undefined, new Date().toISOString().slice(0, 10))).rows,
  };
}
