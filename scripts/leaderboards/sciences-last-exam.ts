// Science's Last Exam v1.0. The 22 December publication changes scores and reports totals.
// Keep that publication separate from the prior nine results and their historical per-task labels.
import { createHash } from 'node:crypto';
import type { MeasureColumn, MeasureTable } from '../../src/lib/measure-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://sciences-last-exam.org/leaderboard';
const digest = '10d31416e91f991d6ab973f54a679176d038b31b159fbca025c887610600b6c9';
const updateDigest = 'fa2bf1c01711d56bfac29a241ad65e0139575ea3b319809497c83672811e1db0';
const asset = 'assets/data.' + digest.slice(0, 16) + '.js';
const updateAsset = 'assets/data.' + updateDigest.slice(0, 16) + '.js';
const hdHarness = 'DiscoveryRSI for Hypothesis Discovery';

const systems = [
  ['gpt', 'GPT-6.1 Sol', 'Codex', 'high'],
  ['claude', 'Claude Opus 5', 'Claude Code', 'high'],
  ['gemini', 'Gemini 4 Argon', 'Codex', 'default'],
  ['deepseek', 'DeepSeek V4.1 Flash', 'Claude Code', 'high'],
  ['qwen', 'Qwen3.8 Max', 'Claude Code', 'default'],
  ['glm', 'GLM-5.3 Flash', 'Claude Code', 'high'],
  ['kimi', 'Kimi K3.1 Pro', 'Claude Code', 'high'],
  ['minimax', 'MiniMax-M3', 'Claude Code', 'high'],
  ['mimo', 'MiMo-V2.6-Pro', 'Claude Code', 'high'],
];
const assessments = [
  ['all', 'All', 'Composite score', '0–100'],
  ['hd', 'Hypothesis Discovery', 'Inspire rate', '%'],
  ['pp', 'Protocol Planning', 'Mean score', '0–100'],
  ['sc', 'Scientific Computing', 'Pass rate', '%'],
  ['so', 'Scientific Software Operation', 'Pass rate', '%'],
  ['eo', 'Experiment Observation', 'Pass rate', '%'],
  ['e2e', 'End-to-end research', 'Score', '0–100'],
];
const columns: MeasureColumn[] = [
  ...assessments.map(([id, name, metric, unit]): MeasureColumn => ({
    name: id === 'all' ? 'Composite' : name, definition: metric + ' for ' + name + '.',
    unit: unit === '%' ? '%' : 'score', better: 'higher', kind: 'score',
  })),
  { name: 'Total cost', definition: 'Agent cost across the four assessments with reported totals.', unit: 'USD', better: 'lower', kind: 'stat' },
  { name: 'Total time', definition: 'Agent time across the four assessments with reported totals.', unit: 'seconds', better: 'lower', kind: 'stat' },
  { name: 'Total tokens', definition: 'Token total published for this model. The publisher does not specify the token accounting method.', unit: 'tokens', better: null, kind: 'stat' },
];

interface Result {
  score: number; scoreLabel: string; cost: number | null; time: number | null;
  costLabel?: string; timeLabel?: string; tokens?: number | null;
}
interface Data {
  version: string; updated: string;
  models: { id: string; name: string; harness: string; setting: string }[];
  capabilities: { id: string; name: string; metric: string; unit: string; harness?: string }[];
  capabilityExtras: { id: string; disabled: boolean }[];
  aggregation: { members: string[]; weights: number[]; cost_time: string };
  results: Record<string, Record<string, Result>>;
}

// A different asset or publication needs its own reviewed table key. Never execute the script.
export function sleAsset(page: string): string {
  const candidates = (page.match(/<script\b[^>]*>/gi) ?? []).filter(tag => /\bsrc\s*=.*data\./is.test(tag));
  const file = [asset, updateAsset].find(f => candidates[0] === '<script src="' + f + '">');
  if (candidates.length !== 1 || !file ||
      !page.includes('SLE v1.0 · 9 models · Updated 22 December 2026</p>') ||
      !page.includes('data-lb-sort="cost"><span>Total cost</span>') ||
      !page.includes('data-lb-sort="time"><span>Total time</span>') ||
      !page.includes('data-lb-sort="tokens">Total tokens<span')) throw new Error('Review SLE asset, date or units');
  return new URL(file, PAGE).href;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;
function matches(value: number, label: string | undefined, kind: 'score' | 'cost' | 'time') {
  const format = { score: /^\d+(?:\.\d{1,2})?$/, cost: /^\$\d{1,3}(?:,\d{3})*\.\d{2,3}$/, time: /^\d{1,3}(?:,\d{3})*$/ };
  if (typeof label !== 'string' || !format[kind].test(label)) return false;
  const places = label.split('.')[1]?.length ?? 0;
  return Math.abs(value - Number(label.replace(/[$,]/g, ''))) <= 0.5 * 10 ** -places + 1e-10;
}

// The Dec 23 page reuses participant keys for different models. The two
// supplemental tables identify participants by their own labels. Neither
// contributes to the v1.0 composite or its four-assessment usage totals.
interface SeparateResult extends Result {
  name: string; estimated?: boolean; preliminary?: boolean; provisional?: boolean; status?: string;
  passed: number; unitsPassed: number; unitsCounted: number; unitScore: number;
  positives: number; versions: number;
}
function additionalTable(key: 'hd' | 'wl', data: Record<string, Result>,
                         resolve: (label: string) => string | undefined): MeasureTable {
  const discovery = key === 'hd';
  const column = (name: string, definition: string, unit: string, score = false): MeasureColumn =>
    ({ name, definition, unit, kind: score ? 'score' : 'stat', better: score ? 'higher' : null });
  const checks = (count: number, total: number, score: number) =>
    Number.isInteger(count) && Number.isInteger(total) && count >= 0 && total > 0 && count <= total &&
    Math.abs(100 * count / total - score) < 1e-10;
  if (!same(Object.keys(data).sort(), systems.map(([id]) => id).sort())) throw new Error('Review SLE supplementary roster');
  const rows = Object.entries(data).flatMap(([id, value]) => {
    const r = value as SeparateResult;
    if (discovery && id === 'minimax' && r.name === 'MiniMax' && r.status === 'Paused' && r.score === null &&
        r.scoreLabel === '—' && r.cost === null && r.time === null && r.tokens == null) return [];
    if (r.status != null || !r.name || !Number.isFinite(r.score) || !matches(r.score, r.scoreLabel, 'score') || r.estimated !== true ||
        !positive(r.cost) || !positive(r.time) || !positive(r.tokens) || !matches(r.cost, r.costLabel, 'cost') ||
        !matches(r.time, r.timeLabel, 'time') || (discovery
          ? !checks(r.positives, r.versions, r.score) || typeof r.preliminary !== 'boolean'
          : !checks(r.passed, 9, r.score) || !checks(r.unitsPassed, r.unitsCounted, r.unitScore) ||
            typeof r.provisional !== 'boolean')) throw new Error('Review SLE supplementary result');
    const model = resolve(r.name);
    const setting = r.preliminary ? 'Preliminary' : r.provisional ? 'Provisional' : undefined;
    return [{
      label: r.name, ...(model ? { model } : {}), ...(setting ? { setting } : {}),
      values: [...(discovery ? [r.score, r.positives, r.versions] :
        [r.score, r.passed, r.unitScore, r.unitsPassed, r.unitsCounted]), r.cost, r.time, r.tokens],
    }];
  });
  if (rows.length !== (discovery ? 8 : 9) ||
      new Set(rows.map(r => r.label)).size !== rows.length) throw new Error('Review SLE supplementary cohort');
  return {
    key: 'sle-' + key + '-2026-12-23',
    title: discovery ? 'Hypothesis Discovery v3 · December 23' : 'Wet-lab Execution · December 23',
    source: PAGE + '?capability=' + key, retrieved: '2026-12-23',
    locator: updateAsset + ' · leaderboard.results.' + key,
    condition: discovery ? 'These separate results cover five datasets. The original composite still uses Hypothesis Discovery v1.0.'
      : 'These separate results cover nine closed-set questions. They do not enter the v1.0 composite.',
    note: 'The publisher marks resource use as estimated.' +
      (discovery ? ' The publisher paused the MiniMax entry without reporting a score.' : ' Unit counts vary by participant.'),
    columns: [
      ...(discovery ? [
        column('Inspire rate', 'Published share of positive versions.', '%', true),
        column('Positives', 'Number of positive versions.', 'count'),
        column('Versions', 'Number of versions evaluated.', 'count'),
      ] : [
        column('Question pass rate', 'Questions passed out of nine.', '%', true),
        column('Passed', 'Number of questions passed.', 'count'),
        column('Unit score', 'Share of counted units passed.', '%', true),
        column('Units passed', 'Number of units passed.', 'count'),
        column('Units counted', 'Number of units counted for this participant.', 'count'),
      ]),
      column('Cost', 'Estimated agent cost.', 'USD'), column('Time', 'Reported agent time.', 'seconds'),
      column('Tokens', 'Reported token usage.', 'tokens'),
    ], rows,
  };
}

export function sleSnapshot(source: string, resolve: (label: string) => string | undefined = () => undefined) {
  const json = source.match(/^window\.SLE\s*=\s*(\{[\s\S]*\});\s*$/)?.[1];
  if (!json || json.match(/"leaderboard"\s*:/g)?.length !== 1) throw new Error('Invalid SLE data wrapper');
  const d: Data = JSON.parse(json).leaderboard;
  const a = d.aggregation;
  const updated = d.updated === '2026-12-23';
  const hd = updated ? 'hd-v1' : 'hd';
  const scopes = assessments.map(([key]) => key === 'hd' ? hd : key);
  const expected = assessments.map(c => c[0] === 'hd' && updated ? [hd, 'Hypothesis Discovery (v1.0)', 'Inspire rate', '%'] : c);
  if (updated) expected.push(['wl', 'Wet-lab Execution', 'Question pass rate', '%'], assessments[1]);
  const names = systems.map(([id]) => id);
  if (d.version !== '1.0' || (!updated && d.updated !== '2026-12-22') ||
      !same(d.models.map(m => [m.id, m.name, m.harness, m.setting]), systems) ||
      !same(d.capabilities.map(c => [c.id, c.name, c.metric, c.unit]), expected) ||
      d.capabilities[1].harness !== 'DiscoveryRSI' ||
      !same(d.capabilityExtras.map(c => [c.id, c.disabled]), updated ? [] : [['wl', true]]) ||
      !same(a.members, ['pp', 'eo', 'sc', 'so', hd, 'e2e']) || !same(a.weights, Array(6).fill(1 / 6)) ||
      !a.cost_time.startsWith('Total cost and agent time summed across tasks for Protocol Planning (40), Scientific Computing (23), Scientific Software Operation (14) and Experiment Observation (30).') ||
      !same(Object.keys(d.results).sort(), expected.map(c => c[0]).sort()) ||
      scopes.some(k => !same(Object.keys(d.results[k]), names))) throw new Error('Review SLE version, roster or calculation');
  const rows = d.models.map(({ id, name, harness, setting }) => {
    const entry = (key: string) => d.results[key][id];
    const scores = scopes.map(key => {
      const r = entry(key);
      if (!Number.isFinite(r.score) || r.score < 0 || r.score > 100 || !matches(r.score, r.scoreLabel, 'score') ||
          (key === 'e2e' && r.score !== 0)) throw new Error('Invalid SLE score');
      // Eight E2E records have separate resource figures. None enters the four-assessment totals.
      if (key === hd || (key === 'e2e' && id === 'qwen')) {
        if (r.cost !== null || r.time !== null || r.tokens != null) throw new Error('Unexpected SLE resource data');
      } else if (!positive(r.cost) || !positive(r.time) || !matches(r.cost, r.costLabel, 'cost') ||
          !matches(r.time, r.timeLabel, 'time') || !(r.tokens === null || positive(r.tokens))) {
        throw new Error('Invalid SLE resources');
      }
      return r.score;
    });
    const total = entry('all');
    const sum = (field: 'cost' | 'time') => ['pp', 'sc', 'so', 'eo'].reduce((v, k) => v + entry(k)[field]!, 0);
    const mean = a.members.reduce((v, k) => v + entry(k).score, 0) / 6;
    if (Math.abs(mean - total.score) > 1e-10 || Math.abs(sum('cost') - total.cost!) > 1e-9 ||
        Math.abs(sum('time') - total.time!) > 1e-9 || !positive(total.tokens)) throw new Error('Invalid SLE totals');
    return { label: name, setting: [harness, setting, hdHarness].join(' · '), values: [...scores, total.cost, total.time, total.tokens] };
  });
  const table: MeasureTable = {
    key: 'sle-1-0-2026-12-22', title: 'Science’s Last Exam v1.0 · 22 December 2026', source: PAGE,
    locator: 'Model rankings · All · ' + asset + ' · leaderboard.results.all', retrieved: '2026-12-23',
    condition: 'The authors give equal weight to six assessments. They report total cost and agent time for 107 tasks across four assessments.',
    note: 'The cost and time totals exclude Hypothesis Discovery and End-to-end research. The publisher lists zero for End-to-end research on all nine entries.',
    columns, rows,
  };
  const resources = assessments.slice(2).map(([key, name]): MeasureTable => ({
    key: 'sle-' + key + '-resources-2026-12-22',
    title: name + ' · resource use',
    source: PAGE, locator: '22 December 2026 · ' + asset + ' · leaderboard.results.' + key,
    retrieved: '2026-12-23',
    condition: key === 'e2e'
      ? 'The data file lists resources for eight systems. The published totals for 107 tasks exclude this assessment.'
      : 'The published totals for 107 tasks include this assessment’s cost and time.',
    note: key === 'e2e'
      ? 'The data file has no resource figures for Qwen3.8 Max. All nine systems scored zero on this assessment.'
      : 'Blank cells indicate missing measurements. The data file gives fractional token counts for some systems.',
    columns: [
      { name: 'Cost', definition: 'Agent cost on this assessment.', kind: 'stat', unit: 'USD', better: 'lower' },
      { name: 'Time', definition: 'Agent time on this assessment.', kind: 'stat', unit: 'seconds', better: 'lower' },
      { name: 'Tokens', definition: 'Token count as reported for this assessment.', kind: 'stat', unit: 'tokens', better: null },
    ],
    rows: d.models.flatMap(({ id }, i) => {
      const r = d.results[key][id];
      return r.cost === null ? [] : [{ ...rows[i], values: [r.cost, r.time, r.tokens ?? null] }];
    }),
  }));
  const ranked: LeaderboardRow[] = d.models.map(({ id, name, harness, setting }) => {
    const total = d.results.all[id];
    const parts = Object.fromEntries(scopes.slice(1).map(k => [k === hd ? 'hd' : k, d.results[k][id].score]));
    return {
      model: name, harness: harness + '; ' + hdHarness, setting: setting + ' · Dec 22 revision',
      score: total.score, preserveSourceNumbers: true,
      // These are totals and must never populate per-task cost or output tokens.
      metrics: { ...parts, totalCost107: total.cost!, totalTime107: total.time!, totalTokens: total.tokens! },
    };
  });
  const extras = updated ? [additionalTable('hd', d.results.hd, resolve), additionalTable('wl', d.results.wl, resolve)] : [];
  return { rows: ranked, tables: { 'sciences-last-exam': [table, ...resources, ...extras] } };
}

async function snapshot(resolve?: (label: string) => string | undefined) {
  const url = sleAsset(await fetchText(PAGE, { redirect: 'error' }));
  await new Promise(resolve => setTimeout(resolve, 1100));
  const source = await fetchText(url, { redirect: 'error' });
  const hash = url.endsWith(updateAsset) ? updateDigest : digest;
  if (createHash('sha256').update(source).digest('hex') !== hash) throw new Error('Review revised SLE publication');
  return sleSnapshot(source, resolve);
}

const board: Leaderboard = {
  benchmark: 'sciences-last-exam',
  parts: {
    e2e: { name: 'End to end research', group: 'Task type' },
    hd: { unit: '%', name: 'Hypothesis discovery', group: 'Task type' },
    pp: { name: 'Protocol planning', group: 'Task type' },
    sc: { unit: '%', name: 'Scientific computing', group: 'Task type' },
    so: { unit: '%', name: 'Scientific software operation', group: 'Task type' },
    eo: { unit: '%', name: 'Experiment observation', group: 'Task type' },
  },
  url: PAGE,
  feed: `${PAGE} (current assets/data.*.js, leaderboard.results.all)`,
  terms: 'SLE publishes the public leaderboard and Apache-2.0 evaluation code. Its contributor terms do not grant redistribution rights to submitted research materials.',
  headlineFromFeed: true,
  headline: 'The December 22 composite gives six assessments equal weight. Cost and time cover 107 tasks across four assessments. Two December 23 tables report different model versions separately.',
  stats: {
    totalCost107: { name: 'Total cost for 107 tasks', unit: 'usd', better: 'lower' },
    totalTime107: { name: 'Total time for 107 tasks', unit: 'seconds', better: 'lower' },
    totalTokens: { name: 'Reported token total', unit: 'tokens' },
  },
  chart: {
    title: 'Composite score vs. cost for 107 tasks',
    x: { key: 'totalCost107', label: 'Total cost for 107 tasks', unit: 'USD', better: 'lower' },
    y: { key: 'score', label: 'Composite score', unit: 'score', better: 'higher' },
    note: 'The cost excludes Hypothesis Discovery and End-to-end research. The composite includes both.',
  },
  fetchWithTables: snapshot,
  async fetch() { return (await snapshot()).rows; },
};
export default board;
