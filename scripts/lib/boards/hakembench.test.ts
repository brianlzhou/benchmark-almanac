import assert from 'node:assert/strict';
import test from 'node:test';
import board, { hakemRows } from '../../leaderboards/hakembench.ts';
import { withoutNonModels } from '../not-models.ts';

// Open test data from ufak AI, HakemBench v1.0, CC BY 4.0, lines 253–270.
// https://huggingface.co/datasets/ufakai/HakemBench/blob/153484bce92b34e29dc3e81cfce60fe4be2bafdc/README.md
const table = [
  '| Rank | Model | Composite | Decision quality | Calibration | Selective automation | Median time (ms) |',
  '|---|---|---|---|---|---|---|',
  '| 1 | Gemini 3.8 Flash | 0.888 [0.876, 0.898] | 0.901 [0.888, 0.910] | 0.806 [0.788, 0.823] | 0.964 [0.957, 0.969] | 1,294.2 |',
  '| 2 | GPT-5.6 Sol | 0.842 [0.827, 0.856] | 0.871 [0.858, 0.880] | 0.727 [0.703, 0.751] | 0.943 [0.935, 0.950] | 808.8 |',
  '| 3 | GLM 5.3 | 0.827 [0.813, 0.839] | 0.855 [0.841, 0.865] | 0.706 [0.686, 0.727] | 0.936 [0.928, 0.943] | 572.2 |',
  '| 4 | Jev 1.13 | 0.825 [0.811, 0.837] | 0.851 [0.837, 0.861] | 0.706 [0.686, 0.725] | 0.935 [0.927, 0.943] | 135.0 |',
  '| 5 | jaredpalmer/kev-4b | 0.688 [0.673, 0.702] | 0.747 [0.731, 0.760] | 0.503 [0.485, 0.521] | 0.866 [0.855, 0.877] | 63.3 |',
  '| 6 | jaredpalmer/kev-9b | 0.666 [0.647, 0.683] | 0.725 [0.708, 0.738] | 0.478 [0.454, 0.502] | 0.852 [0.840, 0.863] | 127.2 |',
  '| 7 | ufakzeka-karar | 0.660 [0.642, 0.677] | 0.705 [0.688, 0.718] | 0.482 [0.456, 0.507] | 0.848 [0.836, 0.859] | 103.6 |',
  '| 8 | Qwen/Qwen3.5-4B | 0.653 [0.629, 0.674] | 0.741 [0.724, 0.754] | 0.438 [0.405, 0.470] | 0.857 [0.844, 0.869] | 249.3 |',
  '| 9 | DeepSeek V4 Pro | 0.633 [0.606, 0.658] | 0.761 [0.746, 0.773] | 0.386 [0.350, 0.424] | 0.862 [0.851, 0.873] | 768.8 |',
  '| 10 | Mapika/decider-2b | 0.491 [0.472, 0.510] | 0.587 [0.568, 0.601] | 0.273 [0.253, 0.297] | 0.737 [0.722, 0.752] | 48.3 |',
  '| 11 | convaiinnovations/laya-multilingual (max_len 1024) | 0.298 [0.276, 0.317] | 0.425 [0.408, 0.438] | 0.113 [0.095, 0.132] | 0.547 [0.529, 0.564] | 116.4 |',
  '| 12 | convaiinnovations/laya-multilingual (max_len 2048) | 0.275 [0.253, 0.297] | 0.418 [0.402, 0.430] | 0.093 [0.076, 0.113] | 0.533 [0.517, 0.550] | 12.2 |',
  '| 13 | Surface-cue baseline◇ | 0.272 [0.255, 0.291] | 0.329 [0.315, 0.341] | 0.111 [0.097, 0.128] | 0.553 [0.534, 0.572] | 0.0 |',
  '| 14 | com-kotobalabs/open-jev-deberta-v3-large | 0.234 [0.213, 0.253] | 0.350 [0.334, 0.363] | 0.073 [0.058, 0.088] | 0.501 [0.483, 0.520] | 330.0 |',
  '| 15 | convaiinnovations/laya (max_len 512) | 0.081 [0.066, 0.100] | 0.233 [0.221, 0.243] | 0.006 [0.004, 0.011] | 0.366 [0.348, 0.384] | 369.4 |',
  '| 16 | convaiinnovations/laya (max_len 2048) | 0.075 [0.055, 0.095] | 0.221 [0.210, 0.230] | 0.005 [0.002, 0.010] | 0.365 [0.346, 0.382] | 15.1 |',
].join('\n');
const heading = '## Leaderboard\n\nBoard of 2026-09-27, open set, 2,000 bootstrap draws.\n\n';
const source = heading + table;
const scores = [0.888, 0.842, 0.827, 0.825, 0.688, 0.666, 0.660, 0.653, 0.633, 0.491, 0.298, 0.275, 0.272, 0.234, 0.081, 0.075];

test('HakemBench keeps the published composites, intervals and median times on the original scale', () => {
  const rows = withoutNonModels(hakemRows(source));
  assert.deepEqual(rows.map(r => r.score), scores);
  assert.deepEqual(rows[0], {
    model: 'Gemini 3.8 Flash', date: '2026-09-27', setting: 'Structured probabilities',
    score: 0.888, low: 0.876, high: 0.898,
    metrics: {
      quality: 0.901, qualityLow: 0.888, qualityHigh: 0.910,
      calibration: 0.806, calibrationLow: 0.788, calibrationHigh: 0.823,
      selective: 0.964, selectiveLow: 0.957, selectiveHigh: 0.969, medianTimeMs: 1294.2,
    },
  });
  for (const row of rows) {
    assert.ok(row.low! <= row.score && row.score <= row.high!);
    assert.deepEqual(Object.keys(row.metrics!).sort(), Object.keys(board.stats).sort());
    assert.equal(row.trials, undefined);
  }
  assert.equal(rows[12].metrics!.medianTimeMs, 0);
  assert.equal(rows[12].setting, 'Fitted on part A');
  assert.equal(rows[6].setting, 'Training informed by earlier test results');
  assert.equal(rows[15].metrics!.calibration, 0.005);
});

test('HakemBench separates Laya input lengths and limits model credit to four exact matches', () => {
  const rows = hakemRows(source);
  assert.equal(board.aliasesOnly, true);
  assert.deepEqual(board.aliases, {
    'Gemini 3.8 Flash': 'gemini-3-8-flash', 'GPT-5.6 Sol': 'gpt-5-6-sol',
    'GLM 5.3': 'glm-5-3', 'Qwen/Qwen3.5-4B': 'qwen3-5-4b',
  });
  assert.equal(rows.filter(r => Object.hasOwn(board.aliases, r.model)).length, 4);
  assert.equal(new Set(rows.map(r => JSON.stringify([r.model, r.setting]))).size, 16);
  assert.deepEqual(rows.filter(r => r.model.startsWith('convaiinnovations/')).map(r => [r.model, r.setting, r.score]), [
    ['convaiinnovations/laya-multilingual', 'max_len 1024', 0.298],
    ['convaiinnovations/laya-multilingual', 'max_len 2048', 0.275],
    ['convaiinnovations/laya', 'max_len 512', 0.081],
    ['convaiinnovations/laya', 'max_len 2048', 0.075],
  ]);
  assert.deepEqual(rows.filter(r => r.date).map(r => r.model), ['Gemini 3.8 Flash', 'GPT-5.6 Sol', 'GLM 5.3', 'DeepSeek V4 Pro']);
  assert.equal(rows[8].setting, 'Option-label log probabilities');
  assert.equal(rows[3].model, 'Jev 1.13');
  assert.equal(rows[3].date, undefined);
});

test('HakemBench ignores other tables and never reconstructs a missing number', () => {
  const other = '| Model | Human check |\n|---|---|\n| Gemini 3.8 Flash | 0.786 |';
  assert.deepEqual(hakemRows(other + '\n\n' + source + '\n\n' + other), hakemRows(source));
  for (const bad of [
    source.replace('0.888 [0.876, 0.898]', ''),
    source.replace('0.901 [0.888, 0.910]', 'N/A'),
    source.replace('0.806 [0.788, 0.823]', '0.806 [, 0.823]'),
    source.replace('0.964 [0.957, 0.969]', '0.964 [0.965, 0.969]'),
    source.replace('0.876, 0.898', '0.876, 1.020'),
    source.replace('1,294.2', '1,29.2'),
    source.replace('0.0 |', ' |'),
    source.replace('0.0 |', '-1.0 |'),
    source.replace('135.0 |', '135.0 | 2 |'),
  ]) assert.throws(() => hakemRows(bad), /HakemBench/);
});

test('HakemBench rejects a different cohort, model, rank, order or table shape', () => {
  for (const bad of [
    source.replace('open set', 'human check'), source.replace('09-27', '09-28'),
    source.replace('Composite', 'Robustness'), source.replace('Jev 1.13', 'Jev 1.14'),
    source.replace('max_len 1024', 'max_len 2048'), source.replace('| 15 |', '| 16 |'),
    source.replace('jaredpalmer/kev-4b', 'other/kev-4b'), source.split('\n').slice(0, -1).join('\n'),
    source + '\n\n' + table, source + '\n\n' + source, source + '\n| 17 | new |',
    heading + '| Model | Human check |\n|---|---|\n| Test | 0.8 |\n\n' + table,
  ]) assert.throws(() => hakemRows(bad), /HakemBench/);
});

test('HakemBench requires the reviewed original release, even if a different document repeats the table', async t => {
  const calls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    calls.push(url);
    return new Response(source);
  });
  await assert.rejects(board.fetch(), /Review the changed/);
  assert.deepEqual(calls, ['https://huggingface.co/datasets/ufakai/HakemBench/raw/153484bce92b34e29dc3e81cfce60fe4be2bafdc/README.md']);
  assert.equal(board.static, 'paper');
  assert.equal(board.url, 'https://arxiv.org/html/2610.02293v1#S6.T3');
});
