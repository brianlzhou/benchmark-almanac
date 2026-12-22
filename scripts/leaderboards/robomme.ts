// RoboMME (University of Michigan and Stanford University): 16 memory-intensive robotic manipulation tasks across 4 suites.
// Reads the inline `var RESULTS = { ... };` dataset from robomme.github.io/leaderboard.html, keeping controls and reference runs separate.
import { isDeepStrictEqual } from 'node:util';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../src/lib/measure-tables.ts';
import { today } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PAGE = 'https://robomme.github.io/leaderboard.html';

interface RoboMmeModel {
  name: string;
  model_type?: string;
  baseline?: boolean;
  reference_only?: boolean;
  training_data_scale?: number;
  training_data_scale_note?: string;
  training_demo_count?: number;
  training_rollouts?: { total: number; lower_bound?: boolean; display_label?: string };
  evaluation_note?: string;
  author_result?: { tasks: Record<string, number> };
  total_size?: string;
  organization?: string;
  tags?: string[];
  api_cost?: { total_usd?: number | null; display_usd?: number | null; approximate?: boolean; evaluation_usd?: number };
  tasks: Record<string, number>;
}

interface RoboMmeResults {
  task_suites: Record<string, string[]>;
  task_suites_labels: Record<string, string>;
  models: RoboMmeModel[];
}

const parseParamsB = (raw?: string): number | undefined => {
  if (!raw) return undefined;
  const m = raw.match(/(\d+(?:\.\d+)?)\s*([BM])/i);
  if (!m) return undefined;
  const val = Number(m[1]);
  return m[2].toUpperCase() === 'M' ? Math.round((val / 1000) * 1000) / 1000 : val;
};

const SUITES: Record<string, string[]> = {
  counting: ['BinFill', 'PickXtimes', 'SwingXtimes', 'StopCube'],
  permanence: ['VideoUnmask', 'VideoUnmaskSwap', 'ButtonUnmask', 'ButtonUnmaskSwap'],
  reference: ['PickHighlight', 'VideoRepick', 'VideoPlaceButton', 'VideoPlaceOrder'],
  imitation: ['MoveCube', 'InsertPeg', 'PatternLock', 'RouteStick'],
};

// The page computes means before rounding. Its first row supplies the task order.
const pct = (v: number) => Math.round((v + Number.EPSILON) * 10000) / 100;
const tasks = Object.values(SUITES).flat();
const suites = Object.keys(SUITES);
const baselines = ['Human', 'SimpleSG+Oracle', 'GroundSG+Oracle'];
const references = ['GPS-VLA (2.2×)'];
const scales = new Map([['SimpleMemVLA', [1, 2]], ['GPS-VLA', [1, 2.2]]]);

function labelFor(m: RoboMmeModel): string {
  const scale = m.training_data_scale;
  if (!scales.has(m.name)) return m.name;
  if (scale == null || !scales.get(m.name)!.includes(scale) ||
      (scale > 1) !== !!m.tags?.includes('extra_data')) throw new Error('RoboMME: review checkpoint scale');
  return m.name + ' (' + scale + '×)';
}

function rates(values: Record<string, number>, order: string[]) {
  if (Object.keys(values ?? {}).length !== tasks.length ||
      tasks.some(k => !Number.isFinite(values[k]) || values[k] < 0 || values[k] > 1))
    throw new Error('RoboMME: incomplete or invalid task grid');
  const mean = (keys: string[]) => pct(keys.reduce((sum, k) => sum + values[k], 0) / keys.length);
  const metrics: Record<string, number> = {};
  for (const [key, group] of Object.entries(SUITES)) {
    metrics[key] = mean(group);
    for (const task of group) metrics[task] = pct(values[task]);
  }
  return { score: mean(order), metrics };
}

const scoreColumn = (name: string, definition: string): MeasureColumn =>
  ({ name, definition, kind: 'score', better: 'higher', unit: '%' });
const stat = (name: string, definition: string, unit: string): MeasureColumn =>
  ({ name, definition, kind: 'stat', better: null, unit });
const rateColumns = [
  scoreColumn('Overall', 'Mean success rate over all 16 tasks.'),
  ...suites.map(k => scoreColumn(k[0].toUpperCase() + k.slice(1), 'Mean success rate on ' + SUITES[k].join(', ') + '.')),
  ...tasks.map(k => scoreColumn(k, 'Success rate on ' + k + '.')),
];
const details = [
  ...rateColumns, stat('Parameters', 'Reported inference parameters in billions.', 'B'),
  stat('Training data', 'Reported training data relative to the standard 1,600 demonstrations. A blank means no multiplier applies or the source gives none.', '×'),
];

function comparison(label: string, values: Record<string, number>, order: string[], model?: string): MeasureRow {
  const { score, metrics } = rates(values, order);
  return { label, ...(model ? { model } : {}), values: [score, ...[...suites, ...tasks].map(k => metrics[k])] };
}

// OOD_MODELS is not JSON. Read the data literals only, never the page's executable code.
function extrapolation(html: string, models: RoboMmeModel[], order: string[]): MeasureRow[] {
  const blocks = [...html.matchAll(/var OOD_MODELS = \[([\s\S]*?)\]\.map\(function\(entry\)/g)];
  if (blocks.length !== 1) throw new Error('RoboMME: missing or ambiguous OOD split');
  const rows: MeasureRow[] = [];
  const seen = new Set<string>();
  const record = /\s*\{\s*name: '([^'\n]+)', (?:scale: (\d+(?:\.\d+)?), )?link: 'https:\/\/[^'\n]+',\s*(?:note: '[^'\n]+',\s*)?attempts: (\d+), successes: (\{[^{}]+\})\s*\}\s*(,|$)/y;
  const source = blocks[0][1].trim();
  while (record.lastIndex < source.length) {
    const match = record.exec(source);
    if (!match) throw new Error('RoboMME: changed OOD record');
    const [, name, scale, attempts, counts] = match;
    const matches = models.filter(m => m.name === name && (scale ? m.training_data_scale === Number(scale) : !m.tags?.includes('extra_data')));
    if (matches.length !== 1) throw new Error('RoboMME: ambiguous OOD checkpoint');
    const label = labelFor(matches[0]);
    const n = Number(attempts);
    const successes = JSON.parse(counts) as Record<string, number>;
    if (seen.has(label) || !Number.isSafeInteger(n) || n < 1 || Object.keys(successes).length !== tasks.length ||
        tasks.some(k => !Number.isSafeInteger(successes[k]) || successes[k] < 0 || successes[k] > n))
      throw new Error('RoboMME: invalid OOD task counts');
    seen.add(label);
    const row = comparison(label, Object.fromEntries(tasks.map(k => [k, successes[k] / n])), order, gpsId(label));
    row.values.push(n, ...tasks.map(k => successes[k]));
    rows.push(row);
  }
  if (rows.length < 7) throw new Error('RoboMME: incomplete OOD split');
  return rows;
}

function gpsId(label: string) {
  return label === 'GPS-VLA (1×)' ? 'gps-vla-1x' : label === 'GPS-VLA (2.2×)' ? 'gps-vla-2-2x' : undefined;
}

export function parseRoboMME(html: string, retrieved: string) {
  const blocks = [...html.matchAll(/var RESULTS = (\{[\s\S]*?\});\r?\n/g)];
  if (blocks.length !== 1) throw new Error('RoboMME: missing or ambiguous results');
  const text = blocks[0][1].replace(/^\s*\/\/.*$/gm, '')
    .replace(/:\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?=\s*[,}\n])/g, (_, a, b) => ': ' + Number(a) / Number(b));
  const data = JSON.parse(text) as RoboMmeResults;
  const published = Object.entries(data.task_suites).map(([k, v]) => [k.toLowerCase(), v]);
  if (published.length !== suites.length || !isDeepStrictEqual(Object.fromEntries(published), SUITES) ||
      !isDeepStrictEqual(data.task_suites_labels, {
        Counting: 'temporal memory', Permanence: 'spatial memory', Reference: 'object memory', Imitation: 'procedural memory',
      })) throw new Error('RoboMME: changed task suites');
  const order = Object.keys(data.models[0]?.tasks ?? {});
  const rows: LeaderboardRow[] = [];
  const baselineRows: MeasureRow[] = [], referenceRows: MeasureRow[] = [], authorRows: MeasureRow[] = [];
  const seen = new Set<string>();
  for (const m of data.models) {
    if (typeof m.name !== 'string' || !m.name.trim() || m.name.trim() !== m.name) throw new Error('RoboMME: missing name');
    const label = labelFor(m);
    if (seen.has(label)) throw new Error('RoboMME: duplicate checkpoint ' + label);
    seen.add(label);
    const isBaseline = baselines.includes(label), isReference = references.includes(label);
    if ((m.baseline ?? false) !== isBaseline || (m.reference_only ?? false) !== isReference ||
        (!isBaseline && /human|oracle/i.test(m.name + ' ' + m.model_type)))
      throw new Error('RoboMME: review ranking status of ' + label);
    const grSac = label === 'GR-SAC';
    if ((grSac && (m.training_rollouts?.total !== 201 || m.training_rollouts.lower_bound !== true ||
          m.training_rollouts.display_label !== '≥200' || m.training_data_scale !== 0 ||
          !Array.isArray(m.tags) || !m.tags.includes('interaction') || m.tags.includes('extra_data') || !m.author_result)) ||
        (label === 'GigaEvo-Robotics' && (m.api_cost?.approximate !== true || m.api_cost.evaluation_usd !== 0 ||
          !Number.isFinite(m.api_cost.total_usd) || !m.tags?.includes('interaction'))) ||
        (label === 'COMPASS2-High' && !m.tags?.includes('interaction')) ||
        (label === 'GPS-VLA (2.2×)' && (m.training_rollouts !== undefined || m.training_demo_count !== 3588 ||
          m.training_data_scale_note !== '3,588 training episodes: 1,600 official demonstrations, 1,737 scripted solver demonstrations and 251 policy corrections.' ||
          !m.evaluation_note?.includes('Test failures'))) ||
        (label === 'GPS-VLA (1×)' && (m.training_rollouts?.total !== 0 || !m.training_data_scale_note?.includes('1,600 official demonstrations'))))
      throw new Error('RoboMME: review training conditions');
    const params = parseParamsB(m.total_size);
    if (m.author_result) {
      const { tasks: scores } = m.author_result;
      rates(scores, order);
      authorRows.push({ label, values: tasks.map(k => pct(scores[k])) });
    }
    // GR-SAC moved to the Interaction leaderboard. Keep its supplementary
    // measurements alongside GPS-VLA so all previous columns remain available.
    if (isReference || isBaseline || grSac) {
      const row = comparison(label, m.tasks, order, gpsId(label));
      row.values.push(params ?? null, m.training_data_scale || null);
      (isBaseline ? baselineRows : referenceRows).push(row);
      if (!grSac) continue;
    }
    const row: LeaderboardRow = { model: label, ...rates(m.tasks, order) };
    if (grSac) row.setting = 'Interaction';
    if (params !== undefined) row.params = params;
    if (m.tags?.includes('open_sourced_model')) row.open = true;
    else if (m.tags?.includes('proprietary_model')) row.open = false;
    const cost = m.api_cost?.total_usd ?? m.api_cost?.display_usd;
    if (typeof cost === 'number' && Number.isFinite(cost) && cost > 0) row.cost = cost;
    rows.push(row);
  }
  const required = [...baselines, ...references, 'GR-SAC', 'GPS-VLA (1×)', 'SimpleMemVLA (1×)', 'SimpleMemVLA (2×)'];
  if (rows.length < 38 || required.some(s => !seen.has(s)) || authorRows.length < 3)
    throw new Error('RoboMME: incomplete comparison');
  const source = PAGE;
  const tables: MeasureTable[] = [
    { key: 'reference-runs', title: 'Training conditions for GR-SAC and GPS-VLA', source, retrieved,
      locator: 'RoboMME, Interaction for GR-SAC and Extra Data for GPS-VLA (2.2×)',
      condition: 'The organizers rank GR-SAC under Interaction. They round its lower bound of 201 training attempts to ≥200. GPS-VLA (2.2×) remains outside the ranking. It used 1,600 official demonstrations, 1,737 solver demonstrations and 251 retained corrections. Test failures guided data collection.',
      note: 'The 251 corrections count retained examples. The authors did not report the total number of attempts.',
      columns: details, rows: referenceRows },
    { key: 'baselines', title: 'Human and oracle baselines', source, retrieved,
      locator: 'RoboMME, Human and the two oracle subgoal controls',
      condition: 'The organizers report these controls separately from the competing methods.',
      columns: details, rows: baselineRows },
    { key: 'author-tasks', title: 'Results reported by the method authors', source, retrieved,
      locator: 'RoboMME, author_result task values in the published results',
      condition: 'The method authors reported these task success rates. The main comparison uses the organizers’ evaluations.',
      columns: rateColumns.slice(5), rows: authorRows },
    { key: 'ood-split', title: 'Generalization beyond the training range', source, retrieved,
      locator: 'RoboMME, OOD Split, attempts and successes by task',
      condition: 'Policies face larger counts, longer sequences and new layouts without adapting to these tasks. The organizers pool attempts across seeds and average the 16 task rates.',
      columns: [...rateColumns, stat('Attempts per task', 'Attempts for each of the 16 tasks across model seeds.', 'count'),
        ...tasks.map(k => stat(k + ' successes', 'Successful trials on ' + k + '.', 'count'))],
      rows: extrapolation(html, data.models, order) },
  ];
  return { rows, tables: { robomme: tables } };
}

async function read(retrieved: string) {
  const response = await fetch(PAGE, { headers: { 'User-Agent': 'benchmark-almanac/1.0' }, redirect: 'error' });
  if (!response.ok) throw new Error('RoboMME leaderboard.html: ' + response.status);
  return parseRoboMME(await response.text(), retrieved);
}

const board: Leaderboard = {
  benchmark: 'robomme',
  url: PAGE,
  feed: PAGE,
  terms: 'Public leaderboard published on GitHub Pages by the RoboMME authors.',
  headline: 'RoboMME averages 16 task success rates. GR-SAC, COMPASS2-High and GigaEvo-Robotics compete under Interaction. GigaEvo-Robotics estimates development cost and reports no API spending during evaluation.',
  costPer: 'run',
  parts: {
    counting: { name: 'Counting', group: 'Suite' },
    permanence: { name: 'Permanence', group: 'Suite' },
    reference: { name: 'Reference', group: 'Suite' },
    imitation: { name: 'Imitation', group: 'Suite' },
    BinFill: { name: 'BinFill', group: 'Task' },
    PickXtimes: { name: 'PickXtimes', group: 'Task' },
    SwingXtimes: { name: 'SwingXtimes', group: 'Task' },
    StopCube: { name: 'StopCube', group: 'Task' },
    VideoUnmask: { name: 'VideoUnmask', group: 'Task' },
    VideoUnmaskSwap: { name: 'VideoUnmaskSwap', group: 'Task' },
    ButtonUnmask: { name: 'ButtonUnmask', group: 'Task' },
    ButtonUnmaskSwap: { name: 'ButtonUnmaskSwap', group: 'Task' },
    PickHighlight: { name: 'PickHighlight', group: 'Task' },
    VideoRepick: { name: 'VideoRepick', group: 'Task' },
    VideoPlaceButton: { name: 'VideoPlaceButton', group: 'Task' },
    VideoPlaceOrder: { name: 'VideoPlaceOrder', group: 'Task' },
    MoveCube: { name: 'MoveCube', group: 'Task' },
    InsertPeg: { name: 'InsertPeg', group: 'Task' },
    PatternLock: { name: 'PatternLock', group: 'Task' },
    RouteStick: { name: 'RouteStick', group: 'Task' },
  },
  async fetch() { return (await read(today())).rows; },
  fetchWithTables(_resolve, retrieved) { return read(retrieved); },
};

export default board;
