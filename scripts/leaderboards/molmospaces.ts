// Ai2's /leaderboard/ms selects combined_easy. The task-count tooltip specifies 0% for
// unreported tasks. A missing file for a listed policy is a failed read, never a zero.
// Source: https://molmospaces.allen.ai/assets/index-BC8wBKEk.js (combined_easy, oracleRates)
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchText, fetchJson, parseCsv } from '../lib/util.ts';

const ROOT = 'https://molmospaces.allen.ai/benchmark/data/';
const FEED = ROOT + 'index.json';
const tasks = new Map([
  ['ms_pick', 'Pick-v1'], ['ms_pick_place', 'Pick & Place-v1'],
  ['ms_open', 'Open-v1'], ['ms_close', 'Close-v1'],
]);
interface Task { id: string; label_short: string; combined?: boolean; policies?: string[] }
type Csv = Record<string, string>;
type Resolve = (name: string) => string | undefined;

const stat = (name: string, definition: string, unit = '%'): MeasureColumn =>
  ({ name, definition, unit, better: null, kind: 'stat' });
const columns: MeasureColumn[] = [
  { name: 'Oracle success', definition: 'Episodes that reached the goal at any point.', unit: '%', better: 'higher', kind: 'score' },
  stat('Oracle lower bound', 'Lower bound of the reported 95% interval for oracle success.'),
  stat('Oracle upper bound', 'Upper bound of the reported 95% interval for oracle success.'),
  { name: 'End success', definition: 'Episodes that satisfied the goal at the end.', unit: '%', better: 'higher', kind: 'score' },
  stat('End lower bound', 'Lower bound of the reported 95% interval for end success.'),
  stat('End upper bound', 'Upper bound of the reported 95% interval for end success.'),
  stat('Episodes', 'Episodes in this task result.', 'count'),
  stat('Oracle successes', 'Episodes that reached the goal at any point.', 'count'),
  stat('End successes', 'Episodes that satisfied the goal at the end.', 'count'),
  stat('Mean joint jerk', 'Mean rate of change of joint acceleration.', 'rad/s³'),
  stat('Joint jerk SD', 'Standard deviation of joint jerk.', 'rad/s³'),
];

async function read(path: string) {
  await new Promise(r => setTimeout(r, 1100));
  const body = await fetchText(ROOT + path);
  const data = body.split(/\r?\n/).filter(line => line.trim() && !line.trimStart().startsWith('#'));
  const header = data[0]?.split(',') ?? [];
  if (!header.length || new Set(header).size !== header.length) throw Error('Invalid MolmoSpaces header: ' + path);
  return parseCsv(data.join('\n'));
}

function result(rows: Csv[], path: string) {
  const overall = rows.filter(r => r.category === 'OVERALL');
  if (overall.length !== 1) throw Error('Expected one MolmoSpaces OVERALL row: ' + path);
  const row = overall[0];
  function value(key: string) {
    const s = row[key]?.trim();
    if (!s || !/^\d+(?:\.\d+)?$/.test(s) || !Number.isFinite(Number(s)))
      throw Error('Invalid MolmoSpaces ' + key + ': ' + path);
    return Number(s);
  }
  const total = value('total');
  if (!Number.isSafeInteger(total) || total < 1) throw Error('Invalid MolmoSpaces episode count: ' + path);
  function rate(prefix: '' | 'oracle_') {
    const count = value(prefix + 'successes');
    const pct = value(prefix ? 'oracle_rate_pct' : 'success_rate_pct');
    const low = value(prefix + 'ci_95_low_pct'), high = value(prefix + 'ci_95_high_pct');
    if (!Number.isSafeInteger(count) || count > total || Math.abs(count * 100 / total - pct) > 0.00500001 ||
        low > pct || pct > high || high > 100)
      throw Error('Inconsistent MolmoSpaces rate or interval: ' + path);
    return { count, pct, low, high };
  }
  const oracle = rate('oracle_');
  // Early files publish only oracle results. Never fill an absent end rate from the oracle rate.
  const hasEnd = ['successes', 'success_rate_pct', 'ci_95_low_pct', 'ci_95_high_pct'].some(key => key in row);
  const end = hasEnd ? rate('') : undefined;
  const values = [oracle.pct, oracle.low, oracle.high, end?.pct ?? null, end?.low ?? null,
    end?.high ?? null, total, oracle.count, end?.count ?? null, value('jerk_joint_mean'), value('jerk_joint_std')];
  return { score: oracle.pct, values };
}

// Ai2 groups entries with Data Source = ID separately. An unspecified source proves neither group.
function settings(meta: Csv) {
  return [meta.VLM && 'VLM ' + meta.VLM, meta['Data Source'] === 'ID' && 'Using MolmoSpaces data'].filter(Boolean);
}

function tested(meta: Csv) {
  const text = meta['Date Tested']?.trim();
  if (!text || text === '—') return;
  const stamp = Date.parse(text + ' UTC');
  if (!Number.isFinite(stamp)) throw Error('Invalid MolmoSpaces test date: ' + text);
  return new Date(stamp).toISOString().slice(0, 10);
}

function modelName(raw: string) {
  const model = raw.replace(/π₀\.₅/g, 'pi0.5').replace(/π₀/g, 'pi0');
  const name = model.replace(/^[\w.-]+\//, '').replace(/[ _]/g, '-');
  const ambiguous = /^(?:gpt-4o|gpt-4|gpt-4-turbo|gpt-3[.-]5-turbo|claude-3[.-]5-sonnet|claude-sonnet-3[.-]5|deepseek-v3|deepseek-r1|gemini-(?:1[.-]5|2[.-]0|2[.-]5)-(?:pro|flash)(?:-preview|-exp|-thinking|-thinking-exp)?)$/i.test(name);
  return ambiguous ? model + ' (snapshot unspecified)' : model;
}

async function load(resolve: Resolve, retrieved: string) {
  const index = await fetchJson<{ tasks: Task[] }>(FEED);
  const selected = index.tasks.filter(t => t.id.startsWith('ms_') && t.id !== 'ms_nav_multitype' && !t.combined);
  if (!index.tasks.some(t => t.id === 'combined_easy' && t.combined) || selected.length !== tasks.size ||
      new Set(selected.map(t => t.id)).size !== tasks.size || selected.some(t => t.label_short !== tasks.get(t.id)))
    throw Error('MolmoSpaces selected tasks changed');

  const entries = new Map<string, { meta: Csv; dates: Set<string | undefined>; metrics: Record<string, number> }>();
  const tables: MeasureTable[] = [];
  for (const [id, title] of tasks) {
    const policies = selected.find(t => t.id === id)?.policies;
    if (!Array.isArray(policies) || !policies.length || new Set(policies).size !== policies.length ||
        policies.some(p => typeof p !== 'string' || !/^[\w-]+(?:\.[\w-]+)*$/.test(p) || p === 'metadata'))
      throw Error('Invalid MolmoSpaces policy list: ' + id);
    const metadata = await read(id + '/metadata.csv');
    const table: MeasureTable = {
      key: id.replaceAll('_', '-'), title, source: FEED, locator: id + '/metadata.csv and ' + id + '/<file>.csv, OVERALL row',
      retrieved, condition: 'Ai2 reports each policy on this task. Each row identifies its results file.',
      note: 'The bounds describe task rates. A blank end result means Ai2 reports only oracle success. Ai2 labels policies that use MolmoSpaces data.',
      columns, rows: [],
    };
    for (const file of policies) {
      const path = id + '/' + file + '.csv';
      const matches = metadata.filter(m => m.file === file);
      const meta = matches[0];
      if (matches.length !== 1 || !meta.Policy?.trim() || !meta.Embodiment?.trim() || !('VLM' in meta) || !('Data Source' in meta))
        throw Error('Missing or ambiguous MolmoSpaces policy: ' + path);
      // Ai2 joins by Policy. The same π₀.₅ DROID uses pi0.5.csv on Pick and pi05.csv elsewhere.
      const model = modelName(meta.Policy.trim());
      const entry = entries.get(model) ?? { meta, dates: new Set<string | undefined>(), metrics: {} as Record<string, number> };
      const identity = ['Policy', 'VLM', 'Embodiment', 'Type', 'Action Space', 'Chunk Size', 'Context Length',
        'Data Source', 'Data Type', 'Affiliation', 'Paper', 'Open Sourced', 'Parameters (B)'];
      if (id in entry.metrics || identity.some(k => entry.meta[k] !== meta[k]))
        throw Error('Duplicate or inconsistent MolmoSpaces policy: ' + path);
      const { score, values } = result(await read(path), path);
      const date = tested(meta);
      entry.metrics[id] = score;
      entry.dates.add(date);
      entries.set(model, entry);
      const setting = [meta.Embodiment, ...settings(meta), date && 'tested ' + date, file + '.csv'].filter(Boolean).join(' · ');
      const hit = resolve(model);
      table.rows.push({ label: meta.Policy.trim(), ...(hit ? { model: hit } : {}), setting, values });
    }
    tables.push(table);
  }
  const rows: LeaderboardRow[] = [];
  for (const [model, { meta, metrics, dates }] of entries) {
    const scores = Object.values(metrics);
    const setting = settings(meta).join(' · ');
    const p = meta['Parameters (B)']?.trim().match(/^(\d+(?:\.\d+)?)B$/i);
    const open = meta['Open Sourced'];
    const submitter = meta.Affiliation?.trim();
    rows.push({
      model, score: scores.reduce((s, x) => s + x, 0) / tasks.size,
      metrics: { ...metrics, taskTypesReported: scores.length },
      ...(setting ? { setting } : {}),
      ...(dates.size === 1 && !dates.has(undefined) ? { date: [...dates][0] } : {}),
      ...(p ? { params: Number(p[1]) } : {}),
      ...(open === 'Yes' || open === 'No' ? { open: open === 'Yes' } : {}),
      ...(submitter && submitter !== '—' ? { submitter } : {}),
      ...(meta.Paper?.trim().startsWith('https://') ? { link: meta.Paper.trim() } : {}),
    });
  }
  return { rows, tables: { molmospaces: tables } };
}

const board: Leaderboard = {
  benchmark: 'molmospaces',
  url: 'https://molmospaces.allen.ai/leaderboard/ms',
  feed: FEED,
  terms: 'Ai2 publishes static leaderboard files at /benchmark/data/. Its robots.txt excludes /api.',
  headline: 'Ai2 averages oracle success across four manipulation tasks and counts each unreported task as zero.',
  stats: { taskTypesReported: { name: 'Task types reported', unit: 'count', note: 'Ai2 selects four tasks for this combined score.' } },
  parts: {
    ms_pick: { name: 'Pick', group: 'Task type' },
    ms_pick_place: { name: 'Pick and place', group: 'Task type' },
    ms_open: { name: 'Open', group: 'Task type' },
    ms_close: { name: 'Close', group: 'Task type' },
  },
  aliases: {
    'Cosmos3-Nano-Policy': 'cosmos3-nano-policy-droid',
    'MolmoAct2 DROID': 'molmoact-2',
    'pi0 DROID': 'pi0',
    'pi0-FAST DROID': 'pi0-fast',
    'pi0.5 DROID': 'pi0-5',
  },
  fetchWithTables: load,
  fetch: async () => (await load(() => undefined, new Date().toISOString().slice(0, 10))).rows,
};
export default board;
