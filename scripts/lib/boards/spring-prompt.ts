// The publisher exports one number per record. A configuration can recur on different days,
// with a different service or on a different clock. Join only within the reviewed scope.
import type { Leaderboard, LeaderboardRow, BoardStat } from '../../leaderboards/types.ts';
import type { MeasureTable, MeasureColumn } from '../../../src/lib/measure-tables.ts';
import { tables, text, type Cell } from '../html.ts';
import { fetchJson, fetchText, today } from '../util.ts';

export type Slug = 'bulletbench' | 'deckbench' | 'catalogbench' | 'roasbench' | 'writingbench';
// Row key, published metric name without the board prefix, unit, direction, coverage.
export type Fields = Record<string, readonly [string, string, string, 'higher' | 'lower', ('range' | 'optional')?]>;
type Values = Record<string, number>;
export type Group = {
  slug: string; name: string; label: string; date: string; service: string; effort: string;
  repeats: number; v: Values;
};
type Schema = Record<string, { title: string; fields: Fields }>;
export type Scope = { groups: Group[]; fields: Fields };
const cc = 'https://creativecommons.org/licenses/by/4.0/';
const provider = 'Spring Prompt (springprompt.com)';
const panel = 'GPT-6.1 Sol, Claude Opus 5.5 and Gemini 3.1 Pro, by majority';
const day = (s: string) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
export function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('Review Spring Prompt ' + reason);
}

export function source(slug: Slug) {
  return {
    benchmark: (slug === 'writingbench' ? 'spring-prompt-' : 'springprompt-') + slug,
    url: 'https://springprompt.com/benchmarks/' + slug,
    feed: 'https://springprompt.com/data/' + slug + '/results.json',
    terms: provider + ' publishes the aggregate data at https://springprompt.com/data under CC BY 4.0 (' + cc + ').',
    retainParticipants: true as const, headlineFromFeed: true as const,
  };
}

function protocol(slug: Slug, r: Record<string, unknown>) {
  const catalog = slug === 'catalogbench';
  check(r.tasks === (slug === 'deckbench' ? '6' : '') &&
    (catalog ? (r.products === '56.0' || r.products === '56') && ['1', '3'].includes(String(r.repeats)) :
      r.products === '' && r.repeats === ''), 'sample');
  const judge = slug === 'writingbench' || slug === 'deckbench' ? panel : catalog ? 'openai/gpt-6.1-sol' : '';
  const services = slug === 'bulletbench' ? ['OpenRouter', 'Gemini API (direct)', 'OpenAI API (direct)', 'Mistral API (direct)'] :
    catalog ? [''] : slug === 'roasbench' ? ['OpenRouter', 'Mistral API (direct)'] : ['OpenRouter'];
  check(r.judge === judge && typeof r.served_by === 'string' && services.includes(r.served_by), 'judge or service');
  const effort = r.reasoning_effort;
  const choices = slug === 'bulletbench' ? ['minimal', 'low', 'none'] : catalog || slug === 'roasbench' ? ['high'] : [];
  check(effort === 'provider default' || typeof effort === 'string' && choices.includes(effort), 'reasoning effort');
  const suffix = effort === 'provider default' ? '' : ' (' + (effort === 'none' ? 'no' : effort) + ' reasoning)';
  const ultra = slug === 'bulletbench' && r.model === 'openai-gpt-6-1-sol' && String(r.configuration).includes('Ultrafast');
  check(r.configuration === String(r.model_name) + (ultra ? ' Ultrafast' : '') + suffix, 'configuration');
}

// These public releases contain one row per measurement. Review new dimensions
// before combining observations that currently have the same configuration.
const releaseFields = new Set(['licence', 'licence_url', 'attribution', 'source_url', 'release',
  'releases_url', 'pinned_url', 'test_your_prompt', 'results']);
const recordFields = new Set(['benchmark', 'metric', 'metric_name', 'direction', 'unit',
  'model', 'model_name', 'developer', 'configuration', 'observed_on', 'served_by', 'reasoning_effort',
  'judge', 'tasks', 'products', 'repeats', 'value', 'ci_low', 'ci_high']);
const request = { credentials: 'omit', redirect: 'error' } as const;

export function parseRelease(slug: Slug, input: unknown, schema: Schema) {
  const d = input as Record<string, unknown>;
  check(d?.licence_url === cc && d.licence === 'Creative Commons Attribution 4.0 International (CC BY 4.0)' &&
    d.attribution === provider && d.source_url === source(slug).url, 'source or licence');
  check(Object.keys(d).every(k => releaseFields.has(k)) &&
    d.releases_url === 'https://springprompt.com/data/releases.json', 'release fields');
  const release = d.release;
  check(typeof release === 'string' && /^\d{4}-\d\d-\d\d-[0-9a-f]{12}$/.test(release) &&
    day(release.slice(0, 10)) && release.slice(0, 10) <= today() && Array.isArray(d.results) && d.results.length, 'release');
  if (Object.hasOwn(d, 'pinned_url'))
    check(d.pinned_url === 'https://springprompt.com/data/releases/' + release + '/' + slug + '/results.json', 'pinned URL');
  const groups = new Map<string, Group>();
  const identities = new Map<string, string>();
  const labels = new Map<string, string>();
  const scopes: Record<string, Scope> = {};
  for (const [code, s] of Object.entries(schema)) scopes[code] = { groups: [], fields: s.fields };
  for (const r of d.results) {
    check(r?.benchmark === slug && typeof r.model === 'string' && /^[a-z0-9-]+$/.test(r.model) &&
      typeof r.model_name === 'string' && r.model_name.trim() && typeof r.developer === 'string' && r.developer.trim() &&
      day(r.observed_on) && r.observed_on <= release.slice(0, 10) && typeof r.metric === 'string', 'model or observation date');
    const keys = Object.keys(r);
    check(keys.length === recordFields.size && keys.every(k => recordFields.has(k)), 'measurement fields');
    protocol(slug, r);
    const identity = JSON.stringify([r.model_name, r.developer]);
    check(!identities.has(r.model) || identities.get(r.model) === identity, 'inconsistent model or developer');
    identities.set(r.model, identity);
    check(!labels.has(r.configuration) || labels.get(r.configuration) === r.model, 'ambiguous configuration label');
    labels.set(r.configuration, r.model);
    const code = slug === 'bulletbench' ? r.metric.split('.')[0] : r.metric.startsWith('marketing.') ? 'marketing' : '';
    const metric = code ? r.metric.slice(code.length + 1) : r.metric;
    check(Object.hasOwn(schema, code) && Object.hasOwn(schema[code].fields, metric), 'unknown measure ' + r.metric);
    const { title, fields } = schema[code];
    const [key, label, unit, direction, coverage] = fields[metric];
    const n = r.value;
    check(r.metric_name === title + ': ' + label && r.direction === direction && r.unit === unit &&
      Number.isFinite(n) && (!unit.startsWith('%') && unit !== 'score out of 100' || n >= 0 && n <= 100) &&
      (['profit', 'roi', 'fix_effect', 'ladder_elo', 'rating'].includes(metric) || n >= 0) &&
      (unit !== 'tokens' || Number.isSafeInteger(n) && n > 0), 'invalid measure ' + r.metric);
    const id = JSON.stringify([code, r.model, r.configuration, r.observed_on, r.served_by]);
    let g = groups.get(id);
    if (!g) {
      g = { slug: r.model, name: r.model_name, label: r.configuration, date: r.observed_on,
        service: r.served_by, effort: r.reasoning_effort, repeats: Number(r.repeats), v: {} };
      groups.set(id, g);
      scopes[code].groups.push(g);
    }
    check(g.name === r.model_name && g.repeats === Number(r.repeats) && !Object.hasOwn(g.v, key), 'duplicate or conflicting metric ' + r.metric);
    g.v[key] = n;
    if (coverage === 'range') {
      const { ci_low: lo, ci_high: hi } = r;
      check(Number.isFinite(lo) && Number.isFinite(hi) && lo < hi && lo <= n && n <= hi &&
        (!unit.startsWith('%') || lo >= 0 && hi <= 100), 'invalid 95% range');
      g.v[key + 'Low'] = lo;
      g.v[key + 'High'] = hi;
    } else check(r.ci_low === null && r.ci_high === null, 'new interval ' + r.metric);
  }
  for (const section of Object.values(scopes)) {
    const required = Object.values(section.fields).filter(f => f[4] !== 'optional');
    check(section.groups.length && section.groups.every(g => required.every(([key]) => Object.hasOwn(g.v, key))), 'incomplete measures');
  }
  return { release, scopes };
}

export async function download(board: Leaderboard, slug: Slug, schema: Schema, headline: string) {
  const data = parseRelease(slug, await fetchJson(board.feed, request), schema);
  check(data.release.slice(0, 10) >= '2026-12-26', 'older release');
  board.terms = source(slug).terms + ' The Almanac groups results by observation from release ' + data.release + '.';
  board.headline = headline + ' We group observations by date. ' + provider +
    ' publishes the data at https://springprompt.com/data under CC BY 4.0. Source release ' + data.release + '.';
  return data;
}

export function agrees(cell: string, n?: number) {
  if (cell === '–') return n === undefined;
  if (!/^[-−]?\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?%?$/.test(cell)) return false;
  const s = cell.replace(/−/g, '-').replace(/[$,]/g, '').replace(/%$/, '');
  if (!/^-?\d+(?:\.\d+)?$/.test(s) || n === undefined) return false;
  return Math.abs(+s - n) <= 0.5 * 10 ** -(s.split('.')[1]?.length ?? 0) + 1e-9;
}
export function number(cell: string, suffix = '') {
  if (cell === '–') return undefined;
  check(cell.endsWith(suffix), 'unexpected display unit');
  const value = Number(cell.slice(0, cell.length - suffix.length).replace(/[$,]/g, '').replace(/−/g, '-'));
  check(Number.isFinite(value) && cell.trim() && agrees(cell.slice(0, cell.length - suffix.length), value), 'invalid numeric cell');
  return value;
}
export function link(c: Cell) {
  const a = c.html.match(/<a[^>]*href="\/models\/([a-z0-9-]+)"[^>]*>(.*?)<\/a>/s);
  check(a, 'model link');
  return { slug: a[1], label: text(a[2]) };
}
export async function table(url: string, headers: string) {
  return selectTable(tables(await fetchText(url, request)), headers);
}
export function selectTable(grids: Cell[][][], headers: string) {
  const matches = grids.filter(t => t[0]?.map(c => c.text).join('|') === headers);
  check(matches.length === 1 && matches[0].length > 1, 'changed headings for ' + headers.split('|')[2]);
  return matches[0].slice(1);
}

// A rounded score alone is not a model identifier. Require a bijection with the full settings table.
export function join(grid: Cell[][], scope: Scope, key = 'score') {
  const buckets = new Map<string, Group[]>();
  for (const g of scope.groups) {
    const k = g.slug + '/' + g.label;
    buckets.set(k, [...(buckets.get(k) ?? []), g]);
  }
  const todo = new Set(scope.groups);
  const result = grid.map(row => {
    const { slug, label } = link(row[1]);
    const cells = row.map(c => c.text);
    // Preserve both signs even when the publisher uses a hyphen as the separator.
    const match = cells[2]?.match(/^([^ ]+)(?: ([-−]?[\d,.]+%?)\s*[–-]\s*([-−]?[\d,.]+%?))?$/);
    check(match, 'score or interval format');
    const [, val, lo, hi] = match;
    const hits = (buckets.get(slug + '/' + label) ?? []).filter(g => agrees(val, g.v[key]) &&
      (g.v[key + 'Low'] === undefined ? !lo : !!lo && !!hi && agrees(lo, g.v[key + 'Low']) && agrees(hi, g.v[key + 'High'])));
    check(hits.length === 1 && todo.has(hits[0]), 'ambiguous or missing ' + label);
    todo.delete(hits[0]);
    return { g: hits[0], cells, modelCell: row[1] };
  });
  check(!todo.size, 'HTML omitted aggregate results');
  return result;
}

export function row(g: Group, unqualifiedFlashDay?: string): LeaderboardRow {
  const { score, scoreLow, scoreHigh, cost, tokens, ...metrics } = g.v;
  check(Number.isFinite(score), 'no headline score for ' + g.label);
  // The score store drops nonpositive costs. A published zero does not establish that a service was free.
  if (cost === 0) metrics.reportedZeroCost = 0;
  let setting: string | undefined;
  if (g.slug === 'minimax-minimax-m3-1-flash' && unqualifiedFlashDay) {
    check(['2026-10-19', '2026-11-04'].includes(g.date), 'new MiniMax observation');
    if (g.date !== unqualifiedFlashDay) setting = 'Observed ' + g.date;
  }
  return { model: g.label, date: g.date, score, metrics, preserveSourceNumbers: true, preserveCostPrecision: true,
    ...(setting ? { setting } : {}), ...(cost > 0 ? { cost } : {}), ...(tokens ? { tokens } : {}),
    ...(scoreLow !== undefined ? { low: scoreLow, high: scoreHigh } : {}) };
}

export const zero: BoardStat = { name: 'Reported zero cost', unit: 'usd', note: 'The source records zero. A matching price may be unavailable.' };
const units: Record<string, string> = {
  'US dollars': 'usd', 'US dollars per answer': 'usd', 'simulated US dollars': 'usd', 'profit per $1 spent': 'usd',
  'milliseconds': 'ms', 'months of 12': 'count', 'claims per product': 'score', 'percentage points': 'score',
  'score out of 100': 'score', 'ladder Elo': 'elo',
};
export function stats(fields: Fields): Record<string, BoardStat> {
  const out: Record<string, BoardStat> = {};
  for (const [key, label, sourceUnit, better, coverage] of Object.values(fields)) {
    if (key === 'score') continue;
    const unit = sourceUnit.startsWith('%') ? '%' : units[sourceUnit] ?? sourceUnit;
    const name = label[0].toUpperCase() + label.slice(1);
    out[key] = { name, unit, better, ...(unit === '%' && sourceUnit.startsWith('% of ') ?
      { note: 'Percentage ' + sourceUnit.slice(2) + '.' } : {}) };
    if (coverage === 'range') {
      out[key + 'Low'] = { name: name + ' lower 95% bound', unit };
      out[key + 'High'] = { name: name + ' upper 95% bound', unit };
    }
  }
  return out;
}

export type Measure = [string, string, string, string, MeasureColumn['better'], MeasureColumn['kind']?];
export function study(board: Leaderboard, release: string, retrieved: string, key: string, title: string,
  condition: string, measures: Measure[], groups: Group[], resolve: (label: string) => string | undefined): MeasureTable {
  return { key, title, source: board.feed, retrieved, condition, displayDecimals: 6,
    locator: provider + ', release ' + release + '. Each row names the observation date.',
    note: 'The Almanac groups measurements by configuration and date. See https://springprompt.com/data for the CC BY 4.0 release (' + cc + ').',
    columns: measures.map(([, name, definition, unit, better, kind]) => ({ name, definition, unit, better, kind: kind ?? 'stat' })),
    rows: groups.map(g => {
      const model = resolve(g.label);
      const setting = ['Observed ' + g.date, g.service, g.repeats ? g.repeats + (g.repeats === 1 ? ' run' : ' runs') : ''].filter(Boolean).join(' · ');
      return { label: g.label, ...(model ? { model } : {}), setting, values: measures.map(([k]) => g.v[k] ?? null) };
    }),
  };
}
