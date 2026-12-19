import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { text } from '../html.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

// The public slug moved to a different dataset. The old model links and even
// some scores occur in both editions, so neither is an edition identifier.
export const editions = {
  'legal-research-bench': { version: '1', slug: 'legal_research_v1', id: 'legal_research', title: 'Legal Research Bench', floor: 107 },
  'legal-research-bench-v2': { version: '2', slug: 'legal_research', id: 'legal_research_v2', title: 'Legal Research Bench v2', floor: 43 },
} as const;
type Benchmark = keyof typeof editions;
type Metrics = Record<string, number>;
type Stored = [string, string, string | null, string | null, number, string | null, number | null, number | null,
  Metrics?, { link?: string; low?: number; high?: number }?];
export type Shard = { rows: Stored[]; others: Stored[] };
type Resolve = (name: string) => { id: string; setting?: string } | null;
type Cell = { text: string; html: string };
type Run = {
  accuracy: number; stderr: number; cost_per_test: number | null; latency: number; harness: string | null;
  token_tasks_measured: number; token_totals: Record<string, number | null>;
  turn_metrics: Record<string, unknown>;
};
type Detail = Run & { provider?: string | null; temperature?: number | null; top_p?: number | null;
  max_output_tokens?: number | null; reasoning?: string | null; reasoning_effort?: string | null;
  compute_effort?: string | null; verbosity?: string | null };
type Chart = {
  metadata: {
    version: string; slug: string; benchmark_id: string; benchmark: string; family: string; total_models: number;
    dataset_type: string; mode: string; runner: string; use_cost_per_test: boolean; token_tasks_measured: number;
    tasks: Record<string, string>; models: string[]; show_stderr?: boolean; show_latency?: boolean;
  };
  tasks: { overall: Record<string, Run> };
};

// Pin the first import to reviewed aggregate measurements and reported settings.
// Once stored, coverage and all persisted fields must survive every further refresh.
const initial = {
  'legal-research-bench': 'e184b73058749e6965d5142a7239a80133a292b317ebb25b1fa111154dab3403',
  'legal-research-bench-v2': 'b951d940a2d285f94c6dc8e83f79067ec0b6227334949cf00b081a2be2ef3060',
};
const HEADER = ['Rank', 'Model', 'All-Pass', 'Cost / Test', 'Tokens / Test', 'Duration / Test'];
const RUN_FIELDS = ['accuracy', 'cost_per_test', 'harness', 'latency', 'stderr', 'token_tasks_measured', 'token_totals', 'turn_metrics'];
const DETAILS = [...RUN_FIELDS, 'provider', 'temperature', 'top_p', 'max_output_tokens', 'reasoning',
  'reasoning_effort', 'compute_effort', 'verbosity'];
const METRICS = {
  token_totals: ['input_tokens', 'output_tokens', 'reasoning_tokens', 'cache_read_tokens', 'cache_write_tokens'],
  turn_metrics: ['tasks_measured', 'avg_turns', 'avg_query_seconds', 'median_query_seconds', 'avg_ttft_seconds', 'output_time_split'],
};
const LAW = 'openai/gpt-6.2-astra-law';
const LINKED_LAW = 'openai/astra-for-law';
const LAW_NAME = 'Astra for Law';
const DATED = 'amazon/ergo-1.0-2026-12-11';
// Dec 9 stored price and Dec 15 displayed price. Keep the historical price
// only for these verified pairs, never for a different model or edition.
const PRICES = new Map<string, [number, number]>([
  ['grok/grok-4.7', [4.92, 2.58]],
  ['openai/gpt-6.1-sol', [3.38, 2.13]],
  ['openai/gpt-6-luna', [0.44, 0.30]],
  ['openai/gpt-6-sol', [4.90, 2.92]],
]);

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Legal Research Bench: review ' + field);
}
const valid = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const rounded = (n?: number) => n === undefined ? undefined : Number(n.toPrecision(5));

const areas = {
  administrative_regulatory: 'Administrative / Regulatory', business_commercial: 'Business & Commercial',
  civil_litigation: 'Civil Litigation', constitutional_civil_rights: 'Constitutional / Civil Rights',
  criminal: 'Criminal', family: 'Family', health: 'Health', immigration: 'Immigration',
};
const reasoning = {
  doctrinal_rule_reasoning: 'Doctrinal Rule Reasoning', statutory_interpretation: 'Statutory Interpretation',
  regulatory_framework_interpretation: 'Regulatory Framework Interpretation',
};
const flags = { reconciliation: 'Reconciliation', temporal_validity: 'Temporal Validity' };
const splitPins = {
  'legal-research-bench': '98cf98e3d5afb273ea3d97bf3278a4c338eafaeebfcbbd55ca6eba77ce330487',
  'legal-research-bench-v2': '4674d812c724418a16f87f28725af043928f58c915b8ebd2b1c587d18b2575f1',
};

// The v1 reasoning chart covers only a 14-model study. Both practice charts and the
// v2 reasoning chart print whole All-Pass percentages for every leaderboard model.
export function legalResearchParts(benchmark: Benchmark) {
  const group = (group: string, labels: Record<string, string>) =>
    Object.fromEntries(Object.entries(labels).map(([key, name]) => [key, { name, group, unit: '%' }]));
  return {
    ...group('Practice area', areas),
    ...(editions[benchmark].version === '2'
      ? { ...group('Reasoning type', reasoning), ...group('Overlay flag', flags) } : {}),
  };
}

export function legalAreaPath(html: string, overall?: object) {
  if (!overall || !Object.hasOwn(overall, LINKED_LAW)) return;
  const files = [...html.matchAll(/<link rel="preload" href="(\/_astro\/benchmark_view_legal_research\.[\w-]+\.json)" as="fetch" crossorigin="anonymous">/g)];
  const views = [...html.matchAll(/&quot;benchmarkViewUrl&quot;:\[0,&quot;([^"]*?)&quot;\]/g)];
  check(files.length === 1 && views.length === 1 && files[0][1] === views[0][1], 'v1 aggregate URL');
  return files[0][1];
}

// The heatmap uses the same name twice. Match each row to all eight keyed
// percentages in the published file. The order of rows carries no identity.
function lawAreas(aggregate: unknown, chart: Chart) {
  const data = aggregate as { metadata: Chart['metadata']; tasks: Record<string, Record<string, Run>> };
  check(isDeepStrictEqual(data?.metadata, chart.metadata) &&
    isDeepStrictEqual(data?.tasks?.overall, chart.tasks.overall), 'v1 aggregate revision');
  return [LAW, LINKED_LAW].map(key => {
    const row: Metrics = {};
    for (const field of Object.keys(areas)) {
      const score = data.tasks[field]?.[key]?.accuracy;
      check(valid(score) && score <= 100, 'v1 law area ' + field);
      row[field] = Math.round(score);
    }
    return { key, row };
  });
}

function heatmap(html: string, legacy: boolean, component: string, title: string, labels: Record<string, string>,
  law?: ReturnType<typeof lawAreas>) {
  const islands = [...html.matchAll(/<astro-island\b([^>]*\bcomponent-export="(?:AreaAllPassHeatmap|CategoryAllPassHeatmap)"[^>]*)>([\s\S]*?)<\/astro-island>/g)]
    .filter(m => m[1].includes('component-export="' + component + '"'));
  const module = legacy ? 'LegalResearchCharts' : 'LegalResearchV2Charts';
  check(islands.length === 1 && islands[0][1].includes('component-url="/_astro/' + module + '.'), component);
  const props = JSON.parse(text(islands[0][1].match(/\bprops="([^"]+)"/)?.[1] ?? '{}'));
  const heading = 'All-Pass Accuracy by Model and ' + title;
  check(isDeepStrictEqual(props.title, [0, heading]) &&
    isDeepStrictEqual(props.dimensionLabel, [0, title === 'Area of Law' ? 'Area of law' : 'Reasoning type']), 'heatmap title props');
  const body = islands[0][2];
  const [head, ...rows] = body.split('<div title="');
  check(text(head.match(/<strong\b[^>]*>([^<]*)<\/strong>/)?.[1] ?? '') === heading &&
    body.includes('% all-pass'), 'heatmap title');
  const fields = new Map(Object.entries(labels).map(([k, name]) => [Object.hasOwn(flags, k) ? '▲ ' + name : name, k]));
  const columns = [...head.matchAll(/<span class="min-w-0">([^<]+)<\/span>/g)].map(m => {
    const k = fields.get(text(m[1]));
    check(k, 'heatmap column');
    return k;
  });
  check(columns.length === fields.size && new Set(columns).size === fields.size, 'heatmap columns');
  const result = new Map<string, Metrics>();
  for (const [i, row] of rows.entries()) {
    const label = row.match(/^([^"]+)"[^>]*><span class="truncate">([^<]+)<\/span><\/div>/);
    check(label, 'heatmap label');
    const name = text(label[1]);
    check(name && name === text(label[2]), 'heatmap model ' + name);
    // Read only the visible percentages. Bar widths and colors are presentation.
    const cell = /<div class="[^"]*\btabular-nums\b[^"]*"[^>]*>(100|[1-9]?[0-9])<\/div>/y;
    cell.lastIndex = label[0].length;
    const scores: Metrics = {};
    for (const key of columns) {
      const value = cell.exec(row);
      check(value, 'heatmap score ' + key);
      scores[key] = Number(value[1]);
    }
    const tail = row.slice(cell.lastIndex);
    check(i === rows.length - 1 ? tail.startsWith('</div></div>') && !tail.includes('tabular-nums') : !tail, 'heatmap width');
    let identity = name;
    if (law && name === LAW_NAME) {
      const hits = law.filter(r => isDeepStrictEqual(r.row, scores));
      check(hits.length === 1, 'ambiguous v1 law heatmap');
      identity = hits[0].key;
    } else if (law) check(name !== LAW && name !== LINKED_LAW, 'v1 law label');
    check(!result.has(identity), 'heatmap model ' + identity);
    result.set(identity, scores);
  }
  return result;
}

/** Both chart copies and the table must belong to the same response. */
export function legalResearchRows(
  benchmark: Benchmark, tables: Cell[][][], charts: unknown[], previous: Shard, resolve: Resolve, html: string, aggregate?: unknown,
): LeaderboardRow[] {
  const edition = editions[benchmark];
  const legacy = edition.version === '1';
  const [first, second] = charts as Chart[];
  const md = first?.metadata;
  const runs = first?.tasks?.overall;
  const table = tables[0];
  check(tables.length === 1 && isDeepStrictEqual(table?.[0]?.map(c => c.text), HEADER), 'All-Pass header');
  check(charts.length === 2 && md && runs && isDeepStrictEqual(md, second?.metadata) &&
    md.version === edition.version && md.slug === edition.slug && md.benchmark_id === edition.id &&
    md.benchmark === edition.title && md.family === 'legal_research', 'edition for ' + benchmark);
  check(md.dataset_type === 'private' && md.mode === 'agentic' && md.runner === 'external' &&
    md.use_cost_per_test === true && md.show_stderr !== false && md.show_latency !== false &&
    md.token_tasks_measured === 208 && md.tasks?.overall === 'Overall' &&
    md.tasks.weighted_pass === 'Weighted Pass', 'evaluation metadata');
  const count = table.length - 1;
  check(count >= edition.floor && md.total_models === count && Array.isArray(md.models) &&
    md.models.length === count && new Set(md.models).size === count && md.models.every(k => Object.hasOwn(runs, k)) &&
    Object.keys(runs).length === count && Object.keys(second.tasks?.overall ?? {}).length === count, 'coverage');

  check(Object.entries(areas).every(([key, name]) => md.tasks[key] === name &&
    md.tasks['weighted_pass__' + key] === name), 'practice area metadata');
  const law = legacy && Object.hasOwn(runs, LINKED_LAW) ? lawAreas(aggregate, second) : undefined;
  const area = heatmap(html, legacy, 'AreaAllPassHeatmap', 'Area of Law', areas, law);
  const category = legacy ? undefined :
    heatmap(html, false, 'CategoryAllPassHeatmap', 'Reasoning Type', { ...reasoning, ...flags });
  check(area.size === count && (!category || category.size === count), 'heatmap coverage');

  const prior = new Map<string, Stored>();
  for (const r of [...previous.rows, ...previous.others]) {
    if (r[0] !== benchmark) continue;
    const key = r[9]?.link ?? r[1];
    check(!prior.has(key), 'duplicate stored link ' + key);
    prior.set(key, r);
  }
  check(prior.size >= edition.floor || prior.size === (legacy ? 105 : 0), 'previous coverage');
  const seed: string[] | undefined = prior.size < edition.floor ? [] : undefined;
  if (seed && legacy) {
    // Sorted complete tuples, including the one entry without a model link.
    const original = [...prior.values()].map(r => JSON.stringify(r)).sort().join('\n');
    check(createHash('sha256').update(original).digest('hex') ===
      '2b92984abe96cef3b6c71ea33442cc0fbd4e1375d5d84d9ff9caf020121663fc', 'original 105 rows');
  }
  const keys = Object.keys(legalResearchParts(benchmark));
  const coverage = [...prior.values()].map(r => keys.filter(k => r[8]?.[k] !== undefined).length);
  const splitSeed: string[] | undefined = coverage.every(n => n === 0) ? [] : undefined;
  check(splitSeed || coverage.every(n => n === keys.length), 'stored heatmap coverage');
  const seen = new Set<string>();
  const names = new Set<string>();
  const identities = new Set<string>();
  const result: LeaderboardRow[] = [];
  for (const [i, cells] of table.slice(1).entries()) {
    check(cells.length === HEADER.length && cells[0].text === String(i + 1), 'row ' + (i + 1));
    const [, cell, headline, price] = cells;
    const links = [...cell.html.matchAll(/\bhref="([^"]*)"/g)].map(m => m[1]);
    const isLaw = legacy && cell.text === LAW_NAME && links.length === 0;
    check(isLaw ? links.length === 0 : links.length === 1 && /^\/models\/[A-Za-z0-9.-]+_[A-Za-z0-9_.+-]+$/.test(links[0]), 'model link ' + cell.text);
    const link = isLaw ? undefined : 'https://www.vals.ai' + links[0];
    const key = isLaw ? LAW : links[0].slice('/models/'.length).replace('_', '/');
    const linkedLaw = legacy && key === LINKED_LAW;
    if (legacy && (cell.text === LAW_NAME || linkedLaw)) check(cell.text === LAW_NAME && (isLaw || linkedLaw), 'law entry');
    const nameKey = law && (isLaw || linkedLaw) ? key : cell.text;
    check(!key.endsWith('/.') && !key.endsWith('/..'), 'model link ' + key);
    const run = runs[key];
    const other: Detail = second.tasks.overall[key];
    check(run && other && !seen.has(key) && !names.has(nameKey) && cell.text &&
      Object.entries(run).every(([k, v]) => isDeepStrictEqual(Reflect.get(other, k), v)), 'chart join ' + key);
    check(Object.keys(run).length === RUN_FIELDS.length && Object.keys(run).every(k => RUN_FIELDS.includes(k)) &&
      Object.keys(other).every(k => DETAILS.includes(k)),
      'run fields ' + key);
    seen.add(key);
    names.add(nameKey);
    check(run.harness === null && /^\d{1,3}\.\d{2}%$/.test(headline.text), 'headline ' + key);
    const score = Number(headline.text.slice(0, -1));
    check(valid(run.accuracy) && run.accuracy <= 100 && score <= 100 && Math.abs(run.accuracy - score) < 0.006, 'score ' + key);
    if (key === 'google/gemini-4-carbon') check(score === (legacy ? 55.77 : 63.94), 'edition score');
    if (key === DATED) check(cell.text === 'Ergo 1.0 (12/11/26)', 'dated model');
    if (key === LAW) check(isLaw && score === 53.85, 'unlinked law entry');
    if (linkedLaw) check(score === 58.17 && price.text === '$23.73' && other.provider === 'OpenAI' &&
      other.reasoning_effort === 'max', 'linked law entry');

    const usd = price.text === '-' ? undefined : Number(price.text.slice(1));
    // Two v1 entries have a dash in the price column despite a non-null chart estimate.
    check(usd === undefined ? run.cost_per_test === null || (legacy && valid(run.cost_per_test) &&
      (key === 'poolside/laguna-m.1' || key === 'poolside/laguna-xs.2'))
      : /^\$\d+\.\d{2}$/.test(price.text) && valid(run.cost_per_test) && Math.abs(usd - run.cost_per_test) < 0.006, 'cost ' + key);
    const measured = run.token_tasks_measured;
    const output = run.token_totals?.output_tokens;
    const turns = run.turn_metrics?.avg_turns;
    check(Number.isInteger(measured) && measured > 0 && measured <= 208 && valid(output) && output > 0 &&
      valid(turns) && turns > 0 && valid(run.latency) && run.latency > 0 && valid(run.stderr) &&
      (run.stderr > 0 || score === 0 || score === 100), 'measurement ' + key);
    // Heatmap rows and columns change order. Join the exact label before stripping a preview date.
    check(area.has(nameKey) && (!category || category.has(cell.text)), 'heatmap join ' + key);
    const splits = { ...area.get(nameKey), ...category?.get(cell.text) };
    if (splitSeed) for (const k of keys) splitSeed.push(JSON.stringify([key, k, splits[k]]));
    const metrics: Metrics = { latency: run.latency };
    if (run.stderr > 0) {
      metrics.ciLow = run.accuracy - 1.96 * run.stderr;
      metrics.ciHigh = run.accuracy + 1.96 * run.stderr;
    }
    metrics.turns = turns;
    metrics.stderr = run.stderr;
    metrics.token_tasks_measured = measured;
    for (const group of ['turn_metrics', 'token_totals'] as const) {
      for (const [field, value] of Object.entries(run[group])) {
        check(METRICS[group].includes(field), group + ' ' + field);
        if (value === null || (group === 'turn_metrics' && field === 'output_time_split')) continue;
        check(valid(value), group + ' ' + field);
        metrics[group + ':' + field] = value;
      }
    }
    for (const field of ['token_totals:input_tokens', 'turn_metrics:tasks_measured', 'turn_metrics:avg_query_seconds', 'turn_metrics:median_query_seconds'])
      check(valid(metrics[field]), field + ' ' + key);
    const turnCount = metrics['turn_metrics:tasks_measured'];
    check(Number.isInteger(turnCount) && turnCount > 0 && turnCount <= 208 &&
      Number.isSafeInteger(output) && Number.isSafeInteger(metrics['token_totals:input_tokens']), 'counts ' + key);

    // Short preview months are display annotations. Keep the full Ergo date.
    const model = cell.text.replace(/\s+\(\d\d\/\d\d\)$/, '');
    // Vals labels this run's effort only in the second chart.
    const helium = !legacy && key === 'google/gemini-helium';
    if (helium) check(model === 'Gemini Helium' && other.provider === 'Google' &&
      other.reasoning_effort === 'high', 'Gemini Helium configuration');
    const setting = linkedLaw ? 'max' : helium ? 'high' : key.endsWith('-thinking') && !/think|reason/i.test(model) ? 'thinking' : undefined;
    seed?.push(JSON.stringify([key, cell.text, headline.text, price.text, run.accuracy, run.stderr, run.latency,
      run.cost_per_test, measured, output, turns, other.provider, other.temperature, other.top_p, other.max_output_tokens,
      other.reasoning, other.reasoning_effort, other.compute_effort, other.verbosity]));
    Object.assign(metrics, splits);
    const row: LeaderboardRow = { model, setting, score, link, cost: usd, tokens: output / measured,
      metrics, low: metrics.ciLow, high: metrics.ciHigh };
    const hit = resolve(model);
    if (isLaw || key === DATED) check(!hit, 'unreviewed model alias ' + model);
    const identity = JSON.stringify([hit?.id ?? model, setting ?? hit?.setting ?? null]);
    check(!identities.has(identity), 'duplicate model and setting ' + key);
    identities.add(identity);
    const old = prior.get(link ?? model);
    if (old) {
      check((hit?.id ?? model) === old[1] && (setting ?? hit?.setting ?? null) === old[2] && old[3] === null &&
        old[4] === score && old[7] === Math.round(output / measured) && old[9]?.link === link &&
        old[9]?.low === rounded(row.low) && old[9]?.high === rounded(row.high), 'stored row ' + key);
      const prices = legacy ? PRICES.get(key) : undefined;
      check(prices ? old[6] === prices[0] && usd === prices[1] : old[6] === (usd && usd > 0 ? Number(usd.toPrecision(4)) : null),
        'stored price ' + key);
      check(old[8] && Object.entries(old[8]).every(([k, v]) => rounded(metrics[k]) === v), 'stored metrics ' + key);
      // Preserve even the sparser historical records and their original field order.
      row.metrics = { ...old[8], ...splits };
      row.cost = old[6] ?? undefined;
      prior.delete(link ?? model);
    }
    result.push(row);
  }
  check(seen.has('google/gemini-4-carbon') && seen.has(DATED) && seen.has('amazon/ergo-1.0') &&
    seen.has('openai/gpt-6.3-astra') && seen.has(LAW) === legacy, 'edition anchors');
  check(prior.size === 0, 'missing stored model');
  if (seed) {
    const sha = createHash('sha256').update(seed.sort().join('\n')).digest('hex');
    check(sha === initial[benchmark], 'initial snapshot for ' + benchmark + ' (' + sha + ')');
  }
  if (splitSeed) {
    const sha = createHash('sha256').update(splitSeed.sort().join('\n')).digest('hex');
    check(sha === splitPins[benchmark], 'initial heatmap snapshot for ' + benchmark + ' (' + sha + ')');
  }
  return result;
}
