import { test } from 'node:test';
import assert from 'node:assert/strict';
import itbench from '../leaderboards/itbench-aa.ts';
import mseb, { msebRows } from '../leaderboards/mseb.ts';
import nextAgents, { nextAgentsRows } from '../leaderboards/nextjs-agent-evals.ts';
import fullApp, { fullAppRows } from '../leaderboards/nextjs-full-app-evals.ts';
import questflow from '../leaderboards/questflow-finance-benchmark.ts';
import rotom, { rotomRows } from '../leaderboards/rotom-champ-bench.ts';
import soapies, { soapiesRows } from '../leaderboards/south-african-code-switched-soap-opera-speech.ts';
import gpu, { gpuRows } from '../leaderboards/swe-gpu-bench.ts';
import tmmlu, { tmmluRows } from '../leaderboards/tmmlu-plus.ts';
import type { LeaderboardRow } from '../leaderboards/types.ts';

/** Serves one body to every fetch the reader makes, for the readers that keep their parser private. */
function serve(t: { mock: { method: typeof import('node:test').mock.method } }, body: () => string) {
  t.mock.method(globalThis, 'fetch', async () => new Response(body()));
}

const td = (v: string, attrs = '') => `<td${attrs}>${v}</td>`;
const tr = (cells: string[], attrs = '') => `<tr${attrs}>${cells.join('')}</tr>`;
const th = (cells: string[]) => `<tr>${cells.map((c) => `<th>${c}</th>`).join('')}</tr>`;
const mdRow = (cells: (string | number)[]) => `| ${cells.join(' | ')} |`;

// ---------------------------------------------------------------- ITBench-AA (Red Hat CSV)

const ITBENCH_COLUMNS = [
  'benchmark.name', 'model.name', 'model.is_oss', 'model.num_params', 'model.precision',
  'harness.name', 'harness.version', 'harness.skills', 'run.complete',
  'configuration.configuration_label', 'configuration.reasoning_effort',
  'metrics.score', 'metrics.n_tasks', 'metrics.n_errors', 'metrics.n_total_tokens',
  'metrics.total_time_seconds', 'metrics.mean_total_time_seconds_per_task',
  'metrics.mean_cost_usd_per_task', 'metrics.mean_output_tokens_per_task',
  'metrics.mean_tokens_per_task', 'metrics.cache_hit_rate',
];

function itbenchRow(over: Record<string, string | undefined> = {}): Record<string, string | undefined> {
  return {
    'benchmark.name': 'ITBench AA', 'model.name': 'Model A', 'model.is_oss': 'True',
    'model.num_params': '32000000000', 'model.precision': 'bf16',
    'harness.name': 'Agent CLI', 'harness.version': '1.2', 'harness.skills': '[]',
    'run.complete': 'True', 'configuration.configuration_label': 'default',
    'configuration.reasoning_effort': 'high',
    'metrics.score': '0.675', 'metrics.n_tasks': '40', 'metrics.n_errors': '2',
    'metrics.n_total_tokens': '900000', 'metrics.total_time_seconds': '4800',
    'metrics.mean_total_time_seconds_per_task': '120', 'metrics.mean_cost_usd_per_task': '0.42',
    'metrics.mean_output_tokens_per_task': '3100', 'metrics.mean_tokens_per_task': '22500',
    'metrics.cache_hit_rate': '0.73',
    ...over,
  };
}

/** 13 complete ITBench AA runs; `over` edits the first one, `extra` appends foreign rows. */
function itbenchCsv(over: Record<string, string | undefined> = {}, extra: Record<string, string | undefined>[] = []): string {
  const body = Array.from({ length: 13 }, (_, i) =>
    itbenchRow(i === 0 ? over : { 'model.name': `Model ${i}` }));
  const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [ITBENCH_COLUMNS.join(','), ...[...body, ...extra].map((r) =>
    ITBENCH_COLUMNS.map((c) => cell(r[c] ?? '')).join(','))].join('\n');
}

const readItbench = async (t: Parameters<typeof serve>[0], csv: string) => {
  serve(t, () => csv);
  return itbench.fetch();
};

test('ITBench-AA scales the 0-1 solve rate to a percentage and keeps each operating statistic', async (t) => {
  const rows = await readItbench(t, itbenchCsv());
  assert.equal(rows.length, 13);
  const [row] = rows;
  assert.equal(row.model, 'Model A');
  assert.equal(row.score, 67.5);
  assert.equal(row.harness, 'Agent CLI 1.2');
  assert.equal(row.setting, 'default, high, bf16');
  assert.equal(row.cost, 0.42);
  // `tokens` is the mean output tokens per task, not the run total.
  assert.equal(row.tokens, 3100);
  assert.equal(row.metrics!.totalTokens, 22500);
  assert.equal(row.metrics!.outputTokens, 3100);
  assert.equal(row.metrics!.n_total_tokens, 900000);
  assert.equal(row.open, true);
  assert.equal(row.params, 32_000_000_000);
  // A rate published as a fraction becomes a percentage; both forms land in the same key.
  assert.equal(row.metrics!.cache_hit_rate, 73);
});

test('ITBench-AA reads only ITBench AA rows and refuses a run from another protocol', async (t) => {
  const foreign = itbenchRow({ 'benchmark.name': 'ITBench Other', 'model.name': 'Model Z' });
  const rows = await readItbench(t, itbenchCsv({}, [foreign]));
  assert.equal(rows.length, 13);
  assert.ok(!rows.some((r) => r.model === 'Model Z'));
  // Fewer than 13 comparable runs is a changed board, not a short board.
  const short = itbenchCsv().split('\n').slice(0, 13).join('\n');
  await assert.rejects(readItbench(t, short), /Incomplete ITBench AA comparison/);
});

test('ITBench-AA rejects an incomplete run, a resized task set and a negative metric', async (t) => {
  for (const over of [
    { 'metrics.score': '' }, { 'metrics.score': '1.5' }, { 'metrics.score': '-0.1' },
    { 'metrics.score': '67.5' }, { 'metrics.n_tasks': '39' }, { 'metrics.n_tasks': '41' },
    { 'run.complete': 'False' },
  ]) await assert.rejects(readItbench(t, itbenchCsv(over)), /Incomplete ITBench AA run/);
  for (const over of [
    { 'metrics.n_errors': '-1' }, { 'metrics.mean_cost_usd_per_task': '-0.01' },
    { 'metrics.total_time_seconds': 'n/a' }, { 'metrics.cache_hit_rate': 'NaN' },
  ]) await assert.rejects(readItbench(t, itbenchCsv(over)), /Invalid ITBench AA metric/);
  for (const over of [
    { 'model.name': '' }, { 'harness.name': '', 'harness.version': '' },
    { 'metrics.n_errors': '' }, { 'metrics.n_errors': '2.5' }, { 'metrics.n_errors': '41' },
    { 'metrics.total_time_seconds': '' }, { 'metrics.mean_total_time_seconds_per_task': '' },
  ]) await assert.rejects(readItbench(t, itbenchCsv(over)), /Missing ITBench AA result/);
});

test('ITBench-AA keeps parameter counts for open models only and refuses a repeated run', async (t) => {
  const [closed] = await readItbench(t, itbenchCsv({ 'model.is_oss': 'False' }));
  assert.equal(closed.open, false);
  assert.equal(closed.params, undefined);
  const [unknown] = await readItbench(t, itbenchCsv({ 'model.is_oss': '' }));
  assert.equal(unknown.open, undefined);
  assert.equal(unknown.params, undefined);
  for (const over of [{ 'model.num_params': '0' }, { 'model.num_params': 'many' }]) {
    const [row] = await readItbench(t, itbenchCsv(over));
    assert.equal(row.params, undefined);
  }
  // The duplicate selector is model + setting + harness.
  const twin = itbenchRow({ 'metrics.score': '0.5' });
  await assert.rejects(readItbench(t, itbenchCsv({}, [twin])), /duplicate configuration/);
  const variant = itbenchRow({ 'configuration.reasoning_effort': 'low', 'metrics.score': '0.5' });
  assert.equal((await readItbench(t, itbenchCsv({}, [variant]))).length, 14);
});

test('ITBench-AA labels every statistic it emits', async (t) => {
  const [row] = await readItbench(t, itbenchCsv());
  for (const key of Object.keys(row.metrics!)) assert.ok(itbench.stats?.[key], `unlabeled metric ${key}`);
  assert.equal(itbench.chart?.x.key, 'totalTokens');
  assert.equal(itbench.stats?.totalTokens?.unit, 'tokens');
  assert.equal(itbench.stats?.cost_usd?.unit, 'usd');
});

// ---------------------------------------------------------------- MSEB (Gradio config)

const MSEB_FAMILIES = ['Classification', 'Clustering', 'Reasoning', 'Reranking', 'Retrieval', 'Transcription'];
const MSEB_HEADERS = ['Rank', 'Model', 'Tags', 'Average ↑',
  ...MSEB_FAMILIES.map((s) => s + (s === 'Transcription' ? ' ↓' : ' ↑'))];

const msebRow = (name: string, over: unknown[] = []) => [
  1, `[${name}](https://example.invalid/${name})`, 'Encoder', 61.5, 70, 55, 62, 58, 64, 18.2,
].map((v, i) => (over[i] === undefined ? v : over[i]));

function msebConfig(rows: unknown[][] = [], headers = MSEB_HEADERS, tab = 'Overall') {
  const body = [...Array.from({ length: 35 }, (_, i) => msebRow(`Model ${i}`)), ...rows];
  return {
    components: [
      { type: 'tabitem', props: { label: 'Per task' } },
      { type: 'dataframe', props: { value: { headers: ['Rank', 'Model'], data: [[1, 'ignored']] } } },
      { type: 'tabitem', props: { label: tab } },
      { type: 'dataframe', props: { value: { headers, data: body } } },
    ],
  };
}

test('MSEB reads the Overall tab only and keeps the published family averages', () => {
  const rows = msebRows(msebConfig([msebRow('Voxel 1')]));
  assert.equal(rows.length, 36);
  const row = rows.at(-1)!;
  assert.equal(row.model, 'Voxel 1');
  assert.equal(row.score, 61.5);
  assert.equal(row.setting, 'Encoder');
  assert.deepEqual(row.metrics, {
    Classification: 70, Clustering: 55, Reasoning: 62, Reranking: 58, Retrieval: 64, Transcription: 18.2,
  });
  // Transcription is a word error rate: the board marks it lower-is-better and it is not a percentage ceiling.
  assert.equal(typeof mseb.parts?.Transcription === 'object' && mseb.parts.Transcription.better, 'lower');
  assert.ok(msebRows(msebConfig([msebRow('High WER', [, , , , , , , , , 140])])).at(-1)!.metrics!.Transcription === 140);
});

test('MSEB refuses a renamed column, a flipped arrow and a short table', () => {
  for (const headers of [
    MSEB_HEADERS.map((h) => (h === 'Transcription ↓' ? 'Transcription ↑' : h)),
    MSEB_HEADERS.map((h) => (h === 'Average ↑' ? 'Average' : h)),
    MSEB_HEADERS.slice(0, -1),
    [...MSEB_HEADERS.slice(0, 4), ...MSEB_FAMILIES.map((s) => s + ' ↑')],
  ]) assert.throws(() => msebRows(msebConfig([], headers)), /Missing MSEB Overall table/);
  assert.throws(() => msebRows({ components: [] }), /Missing MSEB Overall table/);
  assert.throws(() => msebRows(msebConfig([], MSEB_HEADERS, 'Per language')), /Missing MSEB Overall table/);
  const short = msebConfig();
  (short.components[3].props.value as { data: unknown[] }).data.length = 34;
  assert.throws(() => msebRows(short), /Missing MSEB Overall table/);
});

test('MSEB skips a blank family score but refuses an out-of-range or repeated one', () => {
  const blank = msebRows(msebConfig([msebRow('Partial', [, , , , null, null, null, null, null])])).at(-1)!;
  assert.deepEqual(blank.metrics, { Transcription: 18.2 });
  assert.throws(() => msebRows(msebConfig([msebRow('Empty', [, , , , null, null, null, null, null, null])])),
    /Missing MSEB component scores/);
  for (const over of [[, , , , 101], [, , , , -1], [, , , , '70'], [, , , , NaN]]) {
    assert.throws(() => msebRows(msebConfig([msebRow('Bad', over)])), /Invalid MSEB category average/);
  }
  for (const over of [
    [, 'Plain name'], [, '[Only text]'], [, ''], [, , ''], [, , null], [, , , 101], [, , , -1], [, , , '61.5'],
  ]) assert.throws(() => msebRows(msebConfig([msebRow('Bad', over)])), /Invalid MSEB run/);
  // The duplicate selector is model name + tags.
  assert.throws(() => msebRows(msebConfig([msebRow('Twin'), msebRow('Twin')])), /Invalid MSEB run/);
  assert.equal(msebRows(msebConfig([msebRow('Twin'), msebRow('Twin', [, , 'Decoder'])])).length, 37);
});

test('MSEB marks an undated API family as an unlisted entry', () => {
  assert.equal(msebRows(msebConfig([msebRow('GPT-4o')])).at(-1)!.model, 'GPT-4o (snapshot unspecified)');
  assert.equal(msebRows(msebConfig([msebRow('Gemini 2.5 Pro')])).at(-1)!.model, 'Gemini 2.5 Pro (snapshot unspecified)');
  assert.equal(msebRows(msebConfig([msebRow('USM 2')])).at(-1)!.model, 'USM 2');
});

// ---------------------------------------------------------------- Next.js AGENTS.md comparison

const NEXT_AGENT_HEAD = ['Model', 'Agent', 'Avg Duration', 'Avg cost', 'Success Rate', 'With AGENTS.md*'];
const agentCells = (over: (string | undefined)[] = []) =>
  ['Model A', 'Agent CLI', '42.5s', '$1.25', '61.0%', '72.5%'].map((v, i) => over[i] ?? v);

function nextAgentHtml(over: (string | undefined)[] = [], rowCount = 18, previous = true) {
  const body = Array.from({ length: rowCount }, (_, i) =>
    tr((i === 0 ? agentCells(over) : agentCells([`Model ${i}`])).map((c) => td(c))));
  const table = (rows: string[]) => `<table>${th(NEXT_AGENT_HEAD)}${rows.join('')}</table>`;
  const old = table([tr(['Model A, 2024', 'Agent CLI', '9.0s', '$0.10', '10.0%', '12.0%'].map((c) => td(c)))]);
  return `<h2>Current evals</h2>${table(body)}` + (previous ? `<h3>Previously measured</h3>${old}` : '');
}

test('Next.js AGENTS.md keeps duration in seconds and both success rates', () => {
  const rows = nextAgentsRows(nextAgentHtml());
  assert.equal(rows.length, 18);
  const [row] = rows;
  assert.equal(row.model, 'Model A');
  assert.equal(row.harness, 'Agent CLI');
  assert.equal(row.score, 61);
  assert.equal(row.cost, 1.25);
  assert.deepEqual(row.metrics, { latency: 42.5, withDocs: 72.5 });
  assert.equal(nextAgents.stats?.latency?.unit, 'seconds');
  assert.equal(nextAgents.stats?.withDocs?.unit, '%');
  const [effort] = nextAgentsRows(nextAgentHtml(['Model A (high)']));
  assert.equal(effort.model, 'Model A');
  assert.equal(effort.setting, 'high');
  const [free] = nextAgentsRows(nextAgentHtml([, , , 'N/A']));
  assert.equal(free.cost, undefined);
});

test('Next.js AGENTS.md keeps the historical table out of the current one', () => {
  // The historical rows carry a year; one reaching the current table is a changed page.
  assert.throws(() => nextAgentsRows(nextAgentHtml(['Model A, 2024'])), /Invalid Next.js AGENTS.md row/);
  assert.throws(() => nextAgentsRows(nextAgentHtml([], 18, false)), /comparison changed/);
  assert.throws(() => nextAgentsRows(nextAgentHtml([], 16)), /comparison changed/);
  const swapped = `<h3>Previously measured</h3><h2>Current evals</h2>` +
    nextAgentHtml().replace('<h2>Current evals</h2>', '').replace('<h3>Previously measured</h3>', '');
  assert.throws(() => nextAgentsRows(swapped), /comparison changed/);
});

test('Next.js AGENTS.md refuses an unreadable rate, price or duration and a repeated pair', () => {
  for (const over of [[, , , , '101.0%'], [, , , , '61'], [, , , , '-1.0%'], [, , , , 'n/a'],
    [, , , , , '101.0%'], [, , , , , '—']])
    assert.throws(() => nextAgentsRows(nextAgentHtml(over)), /Invalid Next.js success rate/);
  for (const over of [[, , '42.5'], [, , '1m 2s'], [, , ''], [, , , '1.25'], [, , , '$1,250.00'],
    [, , , '-'], [''], [, '']])
    assert.throws(() => nextAgentsRows(nextAgentHtml(over)), /Invalid Next.js AGENTS.md row/);
  const twin = nextAgentHtml().replace('<td>Model 1</td>', '<td>Model A</td>');
  assert.throws(() => nextAgentsRows(twin), /Invalid Next.js AGENTS.md row/);
});

// ---------------------------------------------------------------- Next.js full-application evals

const FULL_APP_HEAD = ['Model', 'Harness', 'Pass rate (pass@1)', 'Tokens (mean)', 'Cost (mean)', 'Time (mean)'];
const fullAppCells = (over: (string | undefined)[] = []) =>
  ['Model A', 'Agent CLI', '62% (55%–69%)', '2.4M (2.1M–2.8M)', '$3.50 ($3.10–$4.05)', '12.5 min (11.0 min–14.25 min)']
    .map((v, i) => over[i] ?? v);

function fullAppMd(over: (string | undefined)[] = [], count = 13, head = '## Models on Next.js 16.1') {
  const body = Array.from({ length: count }, (_, i) =>
    mdRow(i === 0 ? fullAppCells(over) : fullAppCells([`Model ${i}`])));
  return [
    head, '',
    mdRow(FULL_APP_HEAD), mdRow(FULL_APP_HEAD.map(() => '---')), ...body,
    mdRow([`All ${count} models`, '—', '—', '—', '—', '—']), '',
    'Pass rates use 95% Wilson confidence intervals. Tokens include cached input.', '',
  ].join('\n');
}

test('Next.js full-app converts millions of tokens and minutes to seconds, and keeps every bound', () => {
  const rows = fullAppRows(fullAppMd());
  assert.equal(rows.length, 13);
  const [row] = rows;
  assert.equal(row.model, 'Model A');
  assert.equal(row.harness, 'Agent CLI');
  assert.equal(row.setting, 'Next.js 16.1');
  assert.deepEqual([row.score, row.low, row.high], [62, 55, 69]);
  assert.equal(row.cost, 3.5);
  assert.deepEqual(row.metrics, {
    totalTokens: 2_400_000, tokensLow: 2_100_000, tokensHigh: 2_800_000,
    costLow: 3.1, costHigh: 4.05,
    latency: 750, secondsLow: 660, secondsHigh: 855,
  });
  assert.equal(fullApp.stats?.latency?.unit, 'seconds');
  assert.equal(fullApp.stats?.totalTokens?.unit, 'tokens');
});

test('Next.js full-app refuses a missing interval, a reversed one and an impossible pass rate', () => {
  for (const over of [
    [, , '62%'], [, , '62% (55%-69%'], [, , '62.5% (55%–69%)'], [, , '69% (70%–75%)'], [, , '62% (55%–61%)'],
    [, , '101% (99%–102%)'], [, , , '2.4M'], [, , , '2.4M (2.8M–2.1M)'], [, , , '2400000 (2.1M–2.8M)'],
    [, , , , '$3.50'], [, , , , '$3.50 ($4.10–$4.05)'], [, , , , '3.50 ($3.10–$4.05)'],
    [, , , , , '12.5 min'], [, , , , , '12.5 min (14.0 min–11.0 min)'], [, , , , , '750 s (660 s–855 s)'],
  ]) assert.throws(() => fullAppRows(fullAppMd(over)), /Next\.js/);
});

test('Next.js full-app ties the published model count to the rows it reads', () => {
  assert.throws(() => fullAppRows(fullAppMd([], 12)), /Incomplete Next.js full-app comparison/);
  assert.throws(() => fullAppRows(fullAppMd().replace('All 13 models', 'All 14 models')),
    /Incomplete Next.js full-app comparison/);
  assert.throws(() => fullAppRows(fullAppMd().replace(/^\| All 13 models.*$/m, '| Totals | — | — | — | — | — |')),
    /Incomplete Next.js full-app comparison/);
  for (const missing of ['95% Wilson confidence intervals', 'Tokens include cached input'])
    assert.throws(() => fullAppRows(fullAppMd().replace(missing, 'changed')), /method or columns changed/);
  assert.throws(() => fullAppRows(fullAppMd([], 13, '## Models on Rust 1.0')), /method or columns changed/);
  // Two release headings mean two protocols on one page.
  assert.throws(() => fullAppRows(fullAppMd() + '\n## Models on Next.js 17.0\n'), /method or columns changed/);
});

test('Next.js full-app refuses an unnamed harness and a repeated model-harness pair', () => {
  for (const over of [[''], [, ''], [, '—'], ['All 13 models']])
    assert.throws(() => fullAppRows(fullAppMd(over)), /Invalid Next.js model or harness/);
  assert.throws(() => fullAppRows(fullAppMd().replace('| Model 1 |', '| Model A |')),
    /Invalid Next.js model or harness/);
  assert.equal(fullAppRows(fullAppMd().replace('| Model 1 | Agent CLI |', '| Model A | Other CLI |')).length, 13);
});

// ---------------------------------------------------------------- Questflow finance benchmark

interface QuestRow { [k: string]: unknown }
const questRow = (over: QuestRow = {}): QuestRow => ({
  displayName: 'Model A', overall: 71.4, strictPass: 58.2, overallPartial: 66.1,
  costPerTaskUsd: 0.1, medianLatencyMs: 45_000, meanToolCalls: 7.5, taskCount: 179,
  testTime: Date.UTC(2026, 10, 4, 12), overallCi95: [64.2, 78.6],
  pillars: [{ pillar: 'FINANCIAL', score: 73.5 }, { pillar: 'MARKET_SIGNAL', score: 69.2 }],
  ...over,
});

function questHtml(over: QuestRow = {}, board: QuestRow = {}, count = 11) {
  const rows = Array.from({ length: count }, (_, i) => (i === 0 ? questRow(over) : questRow({ displayName: `Model ${i}` })));
  const payload = {
    props: { pageProps: { board: { benchmarkVersion: 'fa-bench-0.1.0', batchKind: 'RELEASE', paperSize: 179, current: true, rows, ...board } } },
  };
  return `<html><body><script id="__NEXT_DATA__" type="application/json">${JSON.stringify(payload)}</script></body></html>`;
}

const readQuest = async (t: Parameters<typeof serve>[0], html: string) => {
  serve(t, () => html);
  return questflow.fetch() as Promise<LeaderboardRow[]>;
};

test('Questflow converts median latency from milliseconds to seconds and keeps the pillar scores', async (t) => {
  const rows = await readQuest(t, questHtml());
  assert.equal(rows.length, 11);
  const [row] = rows;
  assert.equal(row.model, 'Model A');
  assert.equal(row.score, 58.2);
  assert.equal(row.cost, 0.1);
  assert.equal(row.date, '2026-11-04');
  assert.equal(row.metrics!.latency, 45);
  assert.equal(row.metrics!.overall, 71.4);
  assert.equal(row.metrics!.partial, 66.1);
  assert.deepEqual([row.metrics!.overallCiLow, row.metrics!.overallCiHigh], [64.2, 78.6]);
  assert.equal(row.metrics!.FINANCIAL, 73.5);
  assert.equal(row.metrics!.MARKET_SIGNAL, 69.2);
});

test('Questflow derives the efficiency score from cost and latency on the documented log scale', async (t) => {
  // 70% of the cost score plus 30% of the latency score, each 100 at the floor and 0 at the ceiling.
  const [cheap] = await readQuest(t, questHtml({ costPerTaskUsd: 0.01, medianLatencyMs: 10_000 }));
  assert.equal(cheap.metrics!.efficiency, 100);
  const [dear] = await readQuest(t, questHtml({ costPerTaskUsd: 10, medianLatencyMs: 1_800_000 }));
  assert.equal(dear.metrics!.efficiency, 0);
  const [mid] = await readQuest(t, questHtml({ costPerTaskUsd: 0.1, medianLatencyMs: 134.164 }));
  assert.equal(mid.metrics!.efficiency, 76.7);
  // A value under the floor is clamped, never extrapolated past 100.
  const [under] = await readQuest(t, questHtml({ costPerTaskUsd: 0.0001, medianLatencyMs: 1 }));
  assert.equal(under.metrics!.efficiency, 100);
  assert.equal(questflow.chart?.x.key, 'efficiency');
});

test('Questflow refuses another release, batch or task count', async (t) => {
  for (const board of [
    { benchmarkVersion: 'fa-bench-0.2.0' }, { batchKind: 'PILOT' }, { paperSize: 12 }, { current: false },
  ]) await assert.rejects(readQuest(t, questHtml({}, board)), /Missing official rankings/);
  await assert.rejects(readQuest(t, questHtml({}, {}, 10)), /Missing official rankings/);
  await assert.rejects(readQuest(t, questHtml({}, {}, 12)), /Missing official rankings/);
  await assert.rejects(readQuest(t, '<html><body>no payload</body></html>'), /Missing embedded Questflow board/);
});

test('Questflow refuses a run that is missing a published number', async (t) => {
  for (const over of [
    { displayName: '' }, { taskCount: 12 }, { overall: null }, { strictPass: null }, { overallPartial: 'n/a' },
    { costPerTaskUsd: null }, { medianLatencyMs: undefined }, { meanToolCalls: NaN }, { testTime: 'yesterday' },
    { overallCi95: [64.2] }, { overallCi95: null }, { overallCi95: [64.2, null] },
  ]) await assert.rejects(readQuest(t, questHtml(over)), /Incomplete Questflow result/);
});

test('Questflow drops a pillar with no score and labels the two it declares', async (t) => {
  const [row] = await readQuest(t, questHtml({
    pillars: [{ pillar: 'FINANCIAL', score: 73.5 }, { pillar: 'MARKET_SIGNAL', score: null }],
  }));
  assert.equal(row.metrics!.FINANCIAL, 73.5);
  assert.ok(!('MARKET_SIGNAL' in row.metrics!));
  for (const key of Object.keys(questflow.parts ?? {})) assert.ok(questflow.parts?.[key]);
  assert.deepEqual(Object.keys(questflow.parts ?? {}), ['FINANCIAL', 'MARKET_SIGNAL']);
});

// ---------------------------------------------------------------- RotomArena champ bench

const ROTOM_HEAD = ['#', 'Model', 'Main (95% CI) 1', 'Mirror Elo', 'Own-Team Elo',
  'Games (Own/Mirror)', 'Fallback 2', 'Tokens / turn', 'Cost / game'];

interface RotomSpec {
  model?: string; mirror?: number; own?: number; main?: number; own_games?: number; mirror_games?: number;
  trials?: number; fallback?: number; fallbackText?: string; tokens?: number; tokensText?: string; cost?: number; costText?: string;
  attrs?: string; interval?: string; link?: string;
}

function rotomTr(s: RotomSpec = {}) {
  const model = s.model ?? 'Model A';
  const mirror = s.mirror ?? 1600;
  const own = s.own ?? 1560;
  const main = s.main ?? (mirror + own) / 2;
  const ownGames = s.own_games ?? 120;
  const mirrorGames = s.mirror_games ?? 80;
  const trials = s.trials ?? ownGames + mirrorGames;
  const fallback = s.fallback ?? 0.04;
  const tokens = s.tokens ?? 310;
  const cost = s.cost ?? 0.021;
  const band = (v: number) => s.interval ?? `<span>${Math.round(v) - 20}–${Math.round(v) + 20}</span> 95% interval ${Math.round(v) - 20}–${Math.round(v) + 20}`;
  const link = s.link ?? `/models/${model.toLowerCase().replace(/[^\w.-]+/g, '-')}/`;
  const cells = [
    td('1', ' data-value="1"'),
    td(`<a href="${link}">${model}</a>`, ` data-value="${model}"`),
    td(band(main), ` data-value="${main}"`),
    td(band(mirror), ` data-value="${mirror}"`),
    td(band(own), ` data-value="${own}"`),
    td(`${ownGames}/${mirrorGames}`, ` data-value="${trials}"`),
    td(s.fallbackText ?? `${(fallback * 100).toFixed(1)}%`, ` data-value="${fallback}"`),
    td(s.tokensText ?? String(tokens), ` data-value="${tokens}"`),
    td(s.costText ?? `$${cost}`, ` data-value="${cost}"`),
  ];
  return tr(cells, s.attrs ?? ' data-ranked="1" data-open="1"');
}

const ANCHOR: RotomSpec = {
  model: 'GPT-OSS 20B', mirror: 1500, own: 1500, main: 1500,
  interval: 'Fixed by definition', link: '/models/gpt-oss-20b/',
};

function rotomHtml(rows: RotomSpec[] = [], count = 29, version = 'c6') {
  const body = [...Array.from({ length: count }, (_, i): RotomSpec => ({ model: `Model ${i}` })), ANCHOR, ...rows];
  const ratings = `<table>${th(ROTOM_HEAD)}${body.map((r) => rotomTr(r)).join('')}</table>`;
  const meta = `<table>${th(['Version', 'Format', 'Teams', 'Updated'])}` +
    tr([td(version), td('singles'), td('open'), td('2026-12-01')]) + '</table>';
  return `<main>${meta}<p>Main is the mean of the two ladders.</p>${ratings}</main>`;
}

test('RotomArena averages the two ladders and splits the own and mirror game counts', () => {
  const rows = rotomRows(rotomHtml([{ model: 'Champ 1', mirror: 1700, own: 1640, own_games: 90, mirror_games: 60 }]));
  assert.equal(rows.length, 31);
  const row = rows.at(-1)!;
  assert.equal(row.model, 'Champ 1');
  assert.equal(row.score, 1670);
  assert.equal(row.trials, 150);
  assert.equal(row.setting, 'c6');
  assert.equal(row.open, true);
  assert.equal(row.link, 'https://rotomarena.org/models/champ-1/');
  assert.equal(row.metrics!.ownGames, 90);
  assert.equal(row.metrics!.mirrorGames, 60);
  assert.equal(row.metrics!.mirror, 1700);
  assert.equal(row.metrics!.own, 1640);
  // The fallback share is published as a fraction and stored as a percentage.
  assert.equal(row.metrics!.fallback, 4);
  assert.equal(row.metrics!.tokensPerTurn, 310);
  assert.equal(row.metrics!.pricePerGame, 0.021);
  assert.deepEqual([row.low, row.high], [1650, 1690]);
});

test('RotomArena anchors GPT-OSS 20B without an interval and keeps the archived edition out', () => {
  const anchor = rotomRows(rotomHtml()).find((r) => r.model === 'GPT-OSS 20B')!;
  assert.equal(anchor.score, 1500);
  assert.equal(anchor.low, undefined);
  assert.equal(anchor.high, undefined);
  assert.ok(!('mirrorLow' in anchor.metrics!));
  assert.throws(() => rotomRows(rotomHtml([], 29, 'c5')), /Rotom rating version changed/);
  assert.throws(() => rotomRows(rotomHtml().replace('Main is the mean of the two', 'Main is the top of the two')),
    /Rotom rating version changed/);
  assert.throws(() => rotomRows(rotomHtml([], 26)), /Missing ranked Rotom results/);
  const noAnchor = rotomHtml().replace(/<tr data-ranked="1" data-open="1">(?:(?!<\/tr>)[\s\S])*GPT-OSS 20B[\s\S]*?<\/tr>/, rotomTr({ model: 'Model 99' }));
  assert.throws(() => rotomRows(noAnchor), /Missing ranked Rotom results/);
});

test('RotomArena skips a provisional row and refuses an inconsistent one', () => {
  assert.equal(rotomRows(rotomHtml([{ model: 'Provisional', attrs: ' data-ranked="0" data-open="1"' }])).length, 30);
  for (const spec of [
    { main: 1700 }, { own_games: 90, trials: 200 }, { mirror: -1 }, { own: 0 }, { fallback: 1.4 }, { fallback: -0.01 },
    { cost: -0.01 }, { cost: 0 }, { tokens: 310.5 }, { tokens: -5 },
  ]) assert.throws(() => rotomRows(rotomHtml([spec as RotomSpec])), /Inconsistent Rotom run/);
  assert.throws(() => rotomRows(rotomHtml([{ model: 'Model 1' }])), /Inconsistent Rotom run/);
  assert.throws(() => rotomRows(rotomHtml([{ link: 'https://example.invalid/model/' }])), /Inconsistent Rotom run/);
  for (const spec of [
    { attrs: ' data-open="1"' }, { attrs: ' data-ranked="1"' }, { attrs: ' data-ranked="1" data-open="yes"' },
  ]) assert.throws(() => rotomRows(rotomHtml([spec])), /Invalid Rotom row/);
  // A free run must say so in the cell, and an absent token count uses the published dash.
  assert.equal(rotomRows(rotomHtml([{ model: 'Free', cost: 0, costText: 'free' }])).at(-1)!.cost, 0);
  const dashed = rotomRows(rotomHtml([{ model: 'Dashed', tokens: -1, tokensText: '—' }])).at(-1)!;
  assert.ok(!('tokensPerTurn' in dashed.metrics!));
  assert.throws(() => rotomRows(rotomHtml([{ model: 'Hidden', tokens: -1, tokensText: 'n/a' }])), /Inconsistent Rotom run/);
  assert.throws(() => rotomRows(rotomHtml([{ model: 'Wrong', interval: '95% interval 1700–1800' }])), /Invalid Rotom interval/);
});

test('RotomArena labels each ladder and each published statistic', () => {
  const [row] = rotomRows(rotomHtml());
  for (const key of Object.keys(row.metrics!)) {
    if (/(Low|High)$/.test(key)) continue; // interval bounds describe another number
    assert.ok(rotom.parts?.[key] || rotom.stats?.[key], `unlabeled metric ${key}`);
  }
  assert.equal(rotom.chart?.x.key, 'cost');
});

// ---------------------------------------------------------------- Soapies isiXhosa speech

const SOAPIES_HEAD = ['Model', 'Run', 'Soapies TV (391 mixed clips)', 'Notes'];
const soapiesCells = (over: (string | undefined)[] = []) =>
  ['Model A', 'R-0001', '12.3 / 25.4', 'ok'].map((v, i) => over[i] ?? v);

function soapiesMd(over: (string | undefined)[] = [], count = 6, head = SOAPIES_HEAD) {
  const body = Array.from({ length: count }, (_, i) =>
    mdRow(i === 0 ? soapiesCells(over) : soapiesCells([`Model ${i}`, `R-000${i + 1}`])));
  return ['# isiXhosa Speech AI', '', 'Each cell reports CER % / WER %.', '',
    mdRow(head), mdRow(head.map(() => '---')), ...body, ''].join('\n');
}

test('Soapies reads the character error rate as the headline and the word error rate beside it', () => {
  const rows = soapiesRows(soapiesMd());
  assert.equal(rows.length, 6);
  const [row] = rows;
  assert.equal(row.model, 'Model A');
  assert.equal(row.score, 12.3);
  assert.equal(row.metrics!.wer, 25.4);
  assert.equal(row.setting, 'R-0001');
  assert.equal(row.link, 'https://github.com/2Ntlaks/isixhosa-speech-ai/blob/main/runs/R-0001/run.md');
  assert.equal(soapies.stats?.wer?.better, 'lower');
});

test('Soapies skips an unmeasured clip set and refuses an unclear run', () => {
  const dashed = soapiesMd([, , '—'], 7);
  assert.equal(soapiesRows(dashed).length, 6);
  for (const over of [[, , '12.3'], [, , '12.3 / '], [, , 'n/a'], [, , '12,3 / 25,4'], [''],
    [, 'run 1'], [, ''], [, 'R-0001 / R-0002']])
    assert.throws(() => soapiesRows(soapiesMd(over)), /Unclear Soapies run or error rates/);
  // The one documented two-run cell belongs to the Meta CTC result only.
  const meta = soapiesRows(soapiesMd(['Meta Omnilingual CTC 1B v2', 'R-0034 / R-0042']));
  assert.equal(meta[0].setting, 'R-0034');
  assert.throws(() => soapiesRows(soapiesMd(['Other model', 'R-0034 / R-0042'])), /Unclear Soapies run/);
  assert.throws(() => soapiesRows(soapiesMd([, 'R-0002'])), /Unclear Soapies run/);
});

test('Soapies refuses a changed test set, a changed metric pair and a short table', () => {
  assert.throws(() => soapiesRows(soapiesMd([], 6, ['Model', 'Run', 'Soapies TV (210 clips)', 'Notes'])),
    /Unexpected Soapies test set/);
  assert.throws(() => soapiesRows(soapiesMd([], 6, ['Run', 'Model', 'Soapies TV (391 mixed clips)', 'Notes'])),
    /Missing Soapies comparison/);
  assert.throws(() => soapiesRows(soapiesMd().replace('CER % / WER %', 'WER % / CER %')), /Missing Soapies comparison/);
  assert.throws(() => soapiesRows(soapiesMd([], 5)), /Missing Soapies results/);
  assert.throws(() => soapiesRows('# No table here'), /Missing Soapies comparison/);
});

// ---------------------------------------------------------------- SWE-GPU-Bench

const gpuCell = (model: string, framework: string) => `${model}<span class="framework-badge">${framework}</span>`;

function gpuHtml(over: (string | undefined)[] = [], count = 6, head = 'Model|Test % ↓|Compile %|Patch %') {
  const body = Array.from({ length: count }, (_, i) => {
    const cells = i === 0
      ? [over[0] ?? gpuCell('Model A', 'PyTorch'), over[1] ?? '41.2', over[2] ?? '68.4', over[3] ?? '92.1']
      : [gpuCell(`Model ${i}`, 'Triton'), '30.1', '60.2', '90.0'];
    return tr(cells.map((c) => td(c)));
  });
  return `<main><p>General (correctness) has 378 records.</p>` +
    `<table id="current-table"><caption>Updated general set</caption>` +
    th(head.split('|')) + body.join('') + '</table></main>';
}

test('SWE-GPU-Bench keeps the model and its framework apart and reads the nested rates', () => {
  const rows = gpuRows(gpuHtml());
  assert.equal(rows.length, 6);
  const [row] = rows;
  assert.equal(row.model, 'Model A');
  assert.equal(row.harness, 'PyTorch');
  assert.equal(row.setting, 'General set (378 tasks)');
  assert.equal(row.score, 41.2);
  assert.deepEqual(row.metrics, { patchRate: 92.1, compileRate: 68.4 });
  assert.equal(gpu.stats?.compileRate?.better, 'higher');
});

test('SWE-GPU-Bench refuses rates that cannot nest and values outside the scale', () => {
  // A patch must apply before it compiles, and compile before the tests pass.
  for (const over of [[, '70.0', '68.4'], [, '41.2', '95.0', '92.1'], [, '41.2', '68.4', '60.0']])
    assert.throws(() => gpuRows(gpuHtml(over)), /Inconsistent SWE-GPU-Bench rates/);
  for (const over of [[, '101'], [, , '101'], [, , , '101'], [, 'n/a'], [, '-1'], [, '41.2%'], [, '']])
    assert.throws(() => gpuRows(gpuHtml(over)), /Malformed SWE-GPU-Bench row/);
  for (const over of [['Model A'], [`<span class="framework-badge">PyTorch</span>`],
    [gpuCell('', 'PyTorch')], [gpuCell('Model A', '')]])
    assert.throws(() => gpuRows(gpuHtml(over)), /Malformed SWE-GPU-Bench row/);
  assert.throws(() => gpuRows(gpuHtml().replace('<td>Model 1<span', '<td>Model A<span')
    .replace('class="framework-badge">Triton', 'class="framework-badge">PyTorch')), /Malformed SWE-GPU-Bench row/);
});

test('SWE-GPU-Bench refuses a resized general set, a renamed column and a second table', () => {
  assert.throws(() => gpuRows(gpuHtml().replace('378 records', '402 records')), /general set changed/);
  assert.throws(() => gpuRows(gpuHtml().replace('<caption>Updated general set</caption>', '')), /general set changed/);
  assert.throws(() => gpuRows(gpuHtml() + gpuHtml()), /general set changed/);
  assert.throws(() => gpuRows(gpuHtml().replace('id="current-table"', 'id="retained-table"')), /general set changed/);
  assert.throws(() => gpuRows(gpuHtml([], 6, 'Model|Test %|Compile %|Patch %')), /Incomplete SWE-GPU-Bench comparison/);
  assert.throws(() => gpuRows(gpuHtml([], 4)), /Incomplete SWE-GPU-Bench comparison/);
});

// ---------------------------------------------------------------- TMMLU+ v1.0 dataset card

const TMMLU_SUBJECTS = ['STEM', 'Social Science', 'Humanities', 'Other'];
const TMMLU_HEAD = ['model', ...TMMLU_SUBJECTS, 'Average'];
const tmmluCells = (over: (string | undefined)[] = []) =>
  ['model-a', '55.1', '61.3', '58.7', '52.2', '56.8'].map((v, i) => over[i] ?? v);

function tmmluMd(over: (string | undefined)[] = [], count = 47, note = '0-shot direct answering') {
  const body = Array.from({ length: count }, (_, i) =>
    mdRow(i === 0 ? tmmluCells(over) : tmmluCells([`model-${i}`])));
  return ['# TMMLU+ v1.0', '', `Results use ${note}.`, '',
    mdRow(TMMLU_HEAD), mdRow(TMMLU_HEAD.map(() => '---')), ...body, '',
    '## Paper comparison', '', mdRow(['model', 'Score']), mdRow(['---', '---']), mdRow(['model-a', '60.0']), ''].join('\n');
}

const readTmmlu = async (t: Parameters<typeof serve>[0], md: string) => {
  serve(t, () => md);
  return tmmlu.fetch() as Promise<LeaderboardRow[]>;
};

test('TMMLU+ reads the average as the headline and the four subject groups as parts', async (t) => {
  const rows = await readTmmlu(t, tmmluMd());
  assert.equal(rows.length, 47);
  const [row] = rows;
  assert.equal(row.model, 'model-a');
  assert.equal(row.score, 56.8);
  assert.equal(row.setting, 'v1.0, zero-shot direct answering');
  assert.deepEqual(row.metrics, { STEM: 55.1, 'Social Science': 61.3, Humanities: 58.7, Other: 52.2 });
  for (const key of Object.keys(row.metrics!)) assert.ok(tmmlu.parts?.[key], `unlabeled part ${key}`);
});

test('TMMLU+ keeps the paper comparison out and refuses a changed prompt note', async (t) => {
  await assert.rejects(readTmmlu(t, tmmluMd([], 47, '5-shot chain of thought')), /TMMLU\+ v1.0 results missing/);
  await assert.rejects(readTmmlu(t, tmmluMd([], 46)), /TMMLU\+ v1.0 results missing/);
  await assert.rejects(readTmmlu(t, tmmluMd().replace('| model | STEM |', '| model | Science |')),
    /TMMLU\+ v1.0 results missing/);
  // A second table with the same header means two prompt protocols on one card.
  const doubled = tmmluMd() + '\n' + [mdRow(TMMLU_HEAD), mdRow(TMMLU_HEAD.map(() => '---')), mdRow(tmmluCells())].join('\n');
  await assert.rejects(readTmmlu(t, doubled), /TMMLU\+ v1.0 results missing/);
});

test('TMMLU+ refuses an out-of-range accuracy, a blank cell and a repeated model', async (t) => {
  for (const over of [[, '101'], [, '-1'], [, ''], [, 'n/a'], [, '55.1%'], [''],
    [, , , , , '101'], [, , , , , '']])
    await assert.rejects(readTmmlu(t, tmmluMd(over)), /Invalid TMMLU\+ result/);
  await assert.rejects(readTmmlu(t, tmmluMd().replace('| model-1 |', '| model-a |')), /Invalid TMMLU\+ result/);
});

test('TMMLU+ marks a base checkpoint and an undated API family as unlisted entries', async (t) => {
  const named = async (label: string) => (await readTmmlu(t, tmmluMd([label])))[0].model;
  assert.equal(await named('Reka Edge'), 'Reka Edge [TMMLU+ v1.0 release]');
  assert.equal(await named('Qwen/Qwen-14B'), 'Qwen/Qwen-14B [base checkpoint]');
  assert.equal(await named('Gemini-1.5-pro'), 'Gemini-1.5-pro (snapshot unspecified)');
  // An aliased label keeps the board's own spelling; the sync maps it.
  assert.equal(await named('gpt-oss:120b'), 'gpt-oss:120b');
  assert.equal(tmmlu.aliases?.['gpt-oss:120b'], 'gpt-oss-120b');
});

test('Questflow rejects duplicate names, malformed scores and invalid run metadata', async t => {
  for (const invalid of [
    { displayName: 'Model 1' }, { strictPass: -1 }, { strictPass: 150 }, { overall: 120 },
    { overallPartial: -5 }, { costPerTaskUsd: -0.5 }, { medianLatencyMs: -1 }, { meanToolCalls: -1 },
    { overallCi95: [78.6, 64.2] }, { overallCi95: [60, 61] }, { pillars: undefined },
    { testTime: 0 }, { testTime: 1793183467 },
    { pillars: [{ pillar: 'FINANCIAL', score: 9 }, { pillar: 'RISK_CONTROL', score: 51 }] },
    { pillars: [{ pillar: 'MARKET_SIGNAL', score: 10 }, { pillar: 'FINANCIAL', score: 73 }, { pillar: 'FINANCIAL', score: 74 }] },
  ]) await assert.rejects(readQuest(t, questHtml(invalid)), /Questflow/);
});

test('ITBench rejects partial results and a change of cache units', async t => {
  for (const over of [{ 'metrics.cache_hit_rate': '1.1' }, { 'metrics.cache_hit_rate': '150' }, { 'run.complete': '' }]) {
    await assert.rejects(readItbench(t, itbenchCsv(over)), /ITBench AA/);
  }
  const normal = itbenchCsv();
  const ix = normal.split('\n')[0].split(',').indexOf('run.complete');
  const missing = normal.split('\n').map(r => r.split(',').filter((_, i) => i !== ix).join(',')).join('\n');
  await assert.rejects(readItbench(t, missing), /ITBench AA/);
  const archive = normal.split('\n').map((r, i) => {
    const fields = r.split(',');
    if (i) fields[ix] = '';
    return [...fields, ...(i ? ['40', 'ArtificialAnalysis/ITBench-AA'] : ['benchmark.num_tasks', 'benchmark.repo'])].join(',');
  }).join('\n');
  assert.equal((await readItbench(t, archive)).length, 13);
  await assert.rejects(readItbench(t, archive.replace('40,ArtificialAnalysis', '39,ArtificialAnalysis')), /ITBench AA/);
});

test('RotomArena preserves omitted prices and fallback rates as blanks', () => {
  const last = rotomRows(rotomHtml([{ cost: -1, costText: '—', fallback: -1, fallbackText: '—' }])).at(-1)!;
  assert.equal(last.cost, undefined);
  assert.ok(!('pricePerGame' in last.metrics!) && !('fallback' in last.metrics!));
  for (const bad of [{ cost: -1 }, { fallback: -1 }]) assert.throws(() => rotomRows(rotomHtml([bad])), /Inconsistent Rotom run/);
});

test('Next.js full-app requires observed usage and time even when the price is zero', () => {
  for (const over of [[, , , '0M (0M–0M)'], [, , , , , '0 min (0 min–0 min)']])
    assert.throws(() => fullAppRows(fullAppMd(over)), /Next\.js/);
  assert.equal(fullAppRows(fullAppMd([, , , , '$0 ($0–$0)']))[0].cost, 0);
});

test('MSEB treats only the publisher’s direction-specific sort values as missing', () => {
  const partial = msebRows(msebConfig([msebRow('Partial', [, , , , -1e9, 0, -1e9, 58, 64, 1e9])])).at(-1)!;
  assert.deepEqual(partial.metrics, { Clustering: 0, Reranking: 58, Retrieval: 64 });
  for (const over of [[, , , , 1e9], [, , , , , , , , , -1e9], [, , , , , , , , , 1e9 + 1]]) {
    assert.throws(() => msebRows(msebConfig([msebRow('Wrong direction', over)])), /Invalid MSEB category/);
  }
  assert.throws(() => msebRows(msebConfig([msebRow('Empty', [, , , , -1e9, -1e9, -1e9, -1e9, -1e9, 1e9])])),
    /Missing MSEB component/);
});
