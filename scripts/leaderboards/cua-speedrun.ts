import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureTable } from '../../src/lib/measure-tables.ts';
import { readPublicFiles, publishedJSON, requireField as check, requireText } from '../lib/boards/published-values.ts';
import { text } from '../lib/html.ts';
import { makeResolver } from '../lib/models.ts';
import { dataPath, readJson } from '../lib/util.ts';

const benchmark = 'cua-speedrun';
const site = 'https://cuaspeedrun.com/';
const sets = [
  ['osworld-energy50-representative', 'OSWorld · 50 tasks'],
  ['osworld2-k52', 'OSWorld 2.0 · 52 tasks'],
  ['cua-world-long-k26', 'CUA-World · 26 tasks'],
  ['mypcbench-energy38', 'MyPCBench · 38 tasks'],
] as const;
const urls = sets.map(([id], i) => site + (i ? 'dataset-' + id + '.html' : 'results.html'));
const harnesses = new Map([['Claude Code', 'claude-code'], ['Codex', 'codex'], ['Muse Code', 'muse-code']]);
// CMU lists FlashCUA as a separate stack on the 50-task main track.
const flashRuns = new Map([
  [190, ['Qwen4-35B-A3B', 'flashcua-qwen4-35b-a3b-low']],
  [191, ['Meta Muse Glimmer 30B', 'flashcua-muse-glimmer-30b-low']],
  [192, ['DeepSeek-V4.1-Flash-1214', 'flashcua-deepseek-v4.1-flash-1214-low']],
]);
const costs = ['Logged estimate', 'API estimate · logged usage', 'Recorded usage', 'Usage not logged',
  'API estimate · no cache', 'Standard-price proxy · no cache'];

interface Result {
  model: string; model_type: string; release_date: string; model_metadata: { model: string; model_type: string; release_date: string };
  entry_id: number; run_id: string; series: string; variant: string; effort: string; row_type: string;
  provisional: boolean; reference: boolean; ablation: boolean;
  performance: number; time_per_task_sec: number; average_time_per_task_sec: number; median_time_per_task_sec: number;
  cost_usd: number | null; cost_label: string; cost_range_min_usd: number | null; cost_range_max_usd: number | null;
  steps_per_task: number; tool_calls_per_task: number | null; turns_per_task: number | null; average_output_tokens: number | null;
}
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const name = (v: unknown) => typeof v === 'string' && v.trim() === v && !!v && !/[\x00-\x1f<>]/.test(v);

// The JSON feeds the interactive chart. Each visible table row repeats the same values before rounding.
export function speedrunPage(html: string, index: number): Result[] {
  const tabs = [...html.matchAll(/<a class="dataset-tab" href="dataset-([^"]+)\.html"\s*(aria-current="true")?>\s*<span>([^<]+)<\/span>\s*<\/a>/g)];
  check(sets[index] && tabs.length === sets.length && sets.every(([id, label], i) =>
    tabs[i][1] === id && tabs[i][3] === label && !!tabs[i][2] === (i === index)), 'cua-speedrun task set');
  requireText(html, ['<strong>Score</strong> is the mean verifier score over the task set, with partial credit.',
    '<strong>Time</strong> is the mean time per task', '<strong>Cost</strong> is the model API cost per task.',
    'Every configuration ran on the same tasks within its benchmark.']);
  if (!index) requireText(html, ['aria-pressed="true" data-track="main">Main track', 'data-track="all">Include ablations']);
  const json = [...html.matchAll(/<script type="application\/json" data-results-data>([\s\S]*?)<\/script>/g)];
  const totals = [...html.matchAll(/<span data-total-count>(\d+)<\/span>/g)];
  check(json.length === 1 && totals.length === 1, 'cua-speedrun payload');
  const rows = publishedJSON(json[0][1]) as Result[];
  const shown = [...html.matchAll(/<tr data-entry-id="(\d+)"([^>]*)>([\s\S]*?)<\/tr>/g)];
  check(Array.isArray(rows) && rows.length > 0 && rows.length === Number(totals[0][1]) &&
    rows.length === shown.length && rows.length === (html.match(/<tr\b[^>]*\bdata-entry-id=/g) ?? []).length, 'cua-speedrun count');
  const ids = new Set<number>(), runs = new Set<string>(), configs = new Set<string>();
  for (const [i, r] of rows.entries()) {
    const [, id, attrs, cells] = shown[i];
    const key = JSON.stringify([r.series, r.effort]);
    const product = r.model === 'Skydive';
    const reviewed = flashRuns.get(r.entry_id);
    const flash = r.variant === 'FlashCUA';
    if (reviewed || flash) check(!index && flash && reviewed?.[0] === r.model && reviewed?.[1] === r.run_id &&
      r.effort === 'low' && r.model_type === 'open', 'cua-speedrun FlashCUA configuration ' + id);
    const single = r.variant === 'Single tool call' || r.variant === 'Single action';
    check(Number.isSafeInteger(r.entry_id) && r.entry_id > 0 && !ids.has(r.entry_id) && name(r.run_id) &&
      !runs.has(r.run_id) && !configs.has(key) && name(r.model) && name(r.effort) &&
      r.series === (r.variant ? r.model + ' · ' + r.variant : r.model) &&
      (r.variant === '' || single || flash || harnesses.has(r.variant) || ['Direct API', 'Fast I/O', 'ChatGPT for Mac'].includes(r.variant)) &&
      product === (r.variant === 'ChatGPT for Mac') && r.provisional === false && r.reference === false &&
      r.ablation === single && !(index && (single || product)) &&
      (r.row_type === 'evaluation' || (!index && r.row_type === 'published_subset' && r.variant === 'Single tool call' && r.model === 'Kimi K3' && r.effort === 'max') ||
        (!index && r.row_type === 'published_stitch' && (product || (r.model === 'Meta Muse Spark 1.3' && r.effort === 'xhigh')))), 'cua-speedrun configuration ' + id);
    ids.add(r.entry_id);
    runs.add(r.run_id);
    configs.add(key);
    const meta = r.model_metadata;
    check(['closed', 'open'].includes(r.model_type) && meta?.model === r.model && meta.model_type === r.model_type &&
      meta.release_date === r.release_date && /^\d{4}-\d\d-\d\d$/.test(r.release_date) &&
      new Date(r.release_date).toISOString().slice(0, 10) === r.release_date, 'cua-speedrun metadata ' + id);
    check(number(r.performance) && r.performance <= 1 && number(r.time_per_task_sec) && r.time_per_task_sec > 0 &&
      r.time_per_task_sec === r.average_time_per_task_sec && number(r.median_time_per_task_sec) && number(r.steps_per_task) &&
      [r.turns_per_task, r.tool_calls_per_task, r.average_output_tokens].every(v => v === null || number(v)),
      'cua-speedrun measurements ' + id);
    const { cost_usd: cost, cost_range_min_usd: low, cost_range_max_usd: high } = r;
    check(costs.includes(r.cost_label) && (cost === null ? r.cost_label === 'Usage not logged' :
      number(cost) && cost > 0 && r.cost_label !== 'Usage not logged') &&
      (r.cost_label.endsWith('no cache') ? !index && !single && number(low) && number(high) && low <= high && high === cost :
        low === null && high === null), 'cua-speedrun cost ' + id);
    const attr = (k: string) => attrs.match(new RegExp(' data-' + k + '="([^"]*)"'))?.[1];
    const asNumber = (k: string) => /^\d+(?:\.\d+)?$/.test(attr(k) ?? '') ? Number(attr(k)) : NaN;
    const cell = (k: string) => text(cells.match(new RegExp('<td class="num ' + k + '-cell">([\\s\\S]*?)</td>'))?.[1] ?? '');
    check(String(r.entry_id) === id && attr('model') === r.model && attr('model-type') === r.model_type &&
      attr('effort') === r.effort && asNumber('performance') === r.performance && asNumber('time') === r.time_per_task_sec &&
      (cost === null ? attr('cost') === '' : asNumber('cost') === cost) &&
      text(cells.match(/<b>(.*?)<\/b>/)?.[1] ?? '') === r.series && cells.includes('class="effort-chip">' + r.effort + '</span>') &&
      cell('performance') === (100 * r.performance).toFixed(2) + '%' && cell('time') === r.time_per_task_sec.toFixed(1) + 's' &&
      cell('cost') === (cost === null ? '—' : '$' + cost.toFixed(4)), 'cua-speedrun table disagreement ' + id);
  }
  return rows;
}

function mainRow(r: Result): LeaderboardRow {
  const harness = harnesses.has(r.variant) || r.variant === 'FlashCUA' ? r.variant : undefined;
  const metrics: Record<string, number> = {
    meanTime: r.average_time_per_task_sec, medianTime: r.median_time_per_task_sec, steps: r.steps_per_task,
  };
  if (r.tool_calls_per_task !== null) metrics.toolCalls = r.tool_calls_per_task;
  if (r.turns_per_task !== null) metrics.turns = r.turns_per_task;
  // The chart gives average output length. The paper's token totals per task use a different denominator.
  if (r.average_output_tokens !== null) metrics.outputLength = r.average_output_tokens;
  if (r.cost_range_min_usd !== null) metrics.minCost = r.cost_range_min_usd;
  if (r.cost_range_max_usd !== null) metrics.maxCost = r.cost_range_max_usd;
  return {
    model: r.model, harness, setting: [!harness && r.variant, r.effort].filter(Boolean).join(', '),
    score: r.performance * 100, metrics, cost: r.cost_usd ?? undefined, reportedRelease: r.release_date,
    open: r.model === 'Skydive' ? undefined : r.model_type === 'open',
    preserveSourceNumbers: true, preserveCostPrecision: true,
  };
}

type Resolve = (name: string) => string | undefined;
type Stored = [string, string, string, string | null, number, unknown, number | null, unknown, Record<string, number>,
  { reportedRelease: string; open?: boolean }];
type Shard = { rows: Stored[]; others?: Stored[] };

// These are published evaluations. A disappearing run or a revision to an existing result needs review.
export function checkSpeedrunRows(rows: LeaderboardRow[], resolve: Resolve, prior: Shard) {
  const current = new Map<string, LeaderboardRow>();
  for (const r of rows) {
    const id = resolve(r.model);
    check(r.model !== 'Skydive' || !id, 'Skydive product identity');
    const key = JSON.stringify([id ?? '~' + r.model, r.setting, r.harness ?? null]);
    check(!current.has(key), 'cua-speedrun duplicate model configuration');
    current.set(key, r);
  }
  for (const [list, prefix] of [[prior.rows, ''], [prior.others ?? [], '~']] as const) {
    for (const [board, id, setting, harness, score, , cost, , metrics, info] of list) {
      if (board !== benchmark) continue;
      const row = current.get(JSON.stringify([prefix + id, setting, harness]));
      check(row && row.score === score && (cost === null || row.cost === cost) &&
        row.reportedRelease === info.reportedRelease && row.open === info.open &&
        Object.entries(metrics).every(([key, value]) => row.metrics?.[key] === value), 'cua-speedrun stored result ' + id);
    }
  }
}

function supplementary(results: Result[], i: number, resolve: Resolve, retrieved: string): MeasureTable {
  const columns: MeasureColumn[] = [
    { name: 'Score', definition: 'Mean verifier score with partial credit.', unit: '%', better: 'higher', kind: 'score' },
    { name: 'Mean time', definition: 'Mean seconds per task, excluding setup and grading.', unit: 'seconds', better: 'lower', kind: 'stat' },
    { name: 'Median time', definition: 'Median seconds per task.', unit: 'seconds', better: 'lower', kind: 'stat' },
    { name: 'API cost', definition: 'Reported model API cost per task, excluding Modal compute.', unit: 'usd', better: 'lower', kind: 'stat' },
    { name: 'Steps', definition: 'Mean action batches per task.', unit: 'count', better: null, kind: 'stat' },
    { name: 'Tool calls', definition: 'Mean individual actions per task, including waits.', unit: 'count', better: null, kind: 'stat' },
    { name: 'Turns', definition: 'Mean interaction turns per task.', unit: 'count', better: null, kind: 'stat' },
    { name: 'Output length', definition: 'Mean output length in tokens.', unit: 'tokens', better: null, kind: 'stat' },
  ];
  const rows = results.map(r => {
    const model = resolve(r.model);
    const harnessId = harnesses.get(r.variant);
    return {
      label: r.series, ...(model && { model }), ...(harnessId && { harnessId }), setting: r.effort,
      values: [100 * r.performance, r.average_time_per_task_sec, r.median_time_per_task_sec, r.cost_usd,
        r.steps_per_task, r.tool_calls_per_task, r.turns_per_task, r.average_output_tokens],
    };
  });
  const keep = columns.map((_, j) => rows.some(r => r.values[j] !== null));
  return {
    key: i ? sets[i][0] : 'osworld-ablations', title: i ? sets[i][1] : 'OSWorld single-action tests',
    source: urls[i], locator: sets[i][1] + (i ? ', Table' : ', Include ablations'),
    retrieved, condition: i ? 'The authors evaluate the ' + sets[i][1].replace(' · ', ' subset of ') + ' independently.' :
      'These runs restrict action batching on the same 50 OSWorld tasks. The board excludes them from its main track.',
    ...(i >= 2 ? { note: 'A Gemini model grades these tasks.' } : {}),
    columns: columns.filter((_, j) => keep[j]), rows: rows.map(r => ({ ...r, values: r.values.filter((_, j) => keep[j]) })),
  };
}

export function speedrunResults(pages: string[], resolve: Resolve, retrieved: string, prior: Shard) {
  check(pages.length === sets.length, 'cua-speedrun pages');
  const parsed = pages.map(speedrunPage);
  const all = parsed.flat();
  check(new Set(all.map(r => r.run_id)).size === all.length && new Set(all.map(r => r.entry_id)).size === all.length,
    'cua-speedrun repeated run across task sets');
  const rows = parsed[0].filter(r => !r.ablation).map(mainRow);
  checkSpeedrunRows(rows, resolve, prior);
  const tables = parsed.map((items, i) => supplementary(i ? items : items.filter(r => r.ablation), i, resolve, retrieved));
  check(rows.length >= 72 && [4, 28, 4, 4].every((n, i) => tables[i].rows.length >= n), 'cua-speedrun coverage');
  return { rows, tables: { [benchmark]: tables } };
}

async function snapshot(resolve: Resolve, retrieved: string) {
  const pages = await readPublicFiles(...urls);
  return speedrunResults(pages, resolve, retrieved, readJson<Shard>(dataPath('scores', 'rows', 'c.json')));
}

const board: Leaderboard = {
  benchmark, url: urls[0], feed: urls.join(', '), harnesses: 'system',
  terms: 'The authors direct readers to these public aggregate results. Robots.txt allows the pages. The site lists no separate license for scores.',
  headline: 'The main track ranks configurations by mean verifier score on 50 OSWorld tasks, with partial credit.',
  chart: {
    title: 'Task performance', x: { key: 'meanTime', label: 'Mean time per task', unit: 's', better: 'lower' },
    y: { key: 'score', label: 'Mean verifier score', unit: '%', better: 'higher' },
    note: 'The clock runs from the task instruction until the agent finishes or reaches the time limit.',
  },
  stats: {
    meanTime: { name: 'Mean time per task', unit: 'seconds', better: 'lower' },
    medianTime: { name: 'Median time per task', unit: 'seconds', better: 'lower' },
    steps: { name: 'Action batches per task', unit: 'count' },
    toolCalls: { name: 'Individual actions per task', unit: 'count', note: 'The board counts waits as actions.' },
    turns: { name: 'Turns per task', unit: 'count' },
    outputLength: { name: 'Average output length', unit: 'tokens' },
    minCost: { name: 'Low API cost estimate per task', unit: 'usd', better: 'lower' },
    maxCost: { name: 'High API cost estimate per task', unit: 'usd', better: 'lower', note: 'The high estimate assumes no cache hits. Muse Spark 1.1 uses standard API prices as a proxy.' },
  },
  fetchWithTables: snapshot,
  async fetch() {
    const resolve = makeResolver({});
    return (await snapshot(name => resolve(name)?.id, new Date().toISOString().slice(0, 10))).rows;
  },
};
export default board;
