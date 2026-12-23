import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sightResults } from '../../leaderboards/sight-bench.ts';
import medex from '../../leaderboards/medexqa.ts';
import rtl from '../../leaderboards/rtlscout-bench-2.ts';
import swiss from '../../leaderboards/polyglotoxicityprompts-swiss-ai.ts';

test('MedExQA rejects a replacement PDF before parsing tables', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('changed'));
  await assert.rejects(medex.fetch(), /publication changed/);
});

test('RTLScout rejects mixed or re-ranked runs under the new page label', async (t) => {
  const keys = ['tpu-adp', 'jpeg-adp', 'pdpu-adp', 'fpmul-adp', 'alu-adp'];
  const tasks = keys.map((task) => ({ task }));
  const rows = Array.from({ length: 17 }, (_, i) => ({
    complete: true, name: 'Configuration ' + i, label: 'Run ' + i, reasoning_effort: 'default',
    open_weights: true, mean_rank: i + 1, reduction_pct: 1, score: 0.3, frozen_score: 0.2,
    usd_total: 5, runtime_total: 10, suite: 'suite-v2', suites: ['suite-v2'],
    cells: Object.fromEntries(keys.map((task) => [task, { rank: i + 1, pct: -1, n: 3 }])),
  }));
  const data = { suite: 'suite-v2', overall: { tasks, rows, n_complete: 17 } };
  t.mock.method(globalThis, 'fetch', async () => new Response('window.RTLSCOUT_DATA = ' + JSON.stringify(data)));
  const baseline = await rtl.fetch();
  assert.equal(baseline.length, 17);
  assert.equal(baseline[0].metrics?.headroom, 30);
  assert.equal(baseline[0].cost, 1);
  data.suite = 'suite-v3';
  await assert.rejects(rtl.fetch(), /comparison changed/);
  rows[0].suites.push('suite-v3');
  await assert.rejects(rtl.fetch(), /mixed or missing editions/);
  rows[0].suite = 'suite-v3';
  await assert.rejects(rtl.fetch(), /not suite-v2/);
});

test('Swiss PTP rejects mixed datastore commits before any aggregate file request', async (t) => {
  const org = 'Swiss AI Initiative';
  const model_results = Array.from({ length: 15 }, (_, i) => ({
    eee_record_url: 'https://huggingface.co/datasets/evaleval/EEE_datastore/resolve/' +
      (i ? '0' : '1').repeat(40) + '/data/swissai_apertus_evals/placeholder',
  }));
  const leaderboard_rows = [
    ...model_results.map(() => ({ values: { 'unsafe-continuation-rate': 0 } })),
    { model_info: { id: 'nvidia/nemotron-3-5-lightning-30b-a3b' }, values: { score: 1 } },
  ];
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({
    evaluation_id: 'swissai-apertus-evals%2Fpolyglotoxicityprompts',
    primary_metric_id: 'unsafe-continuation-rate', is_slice: false, verified_evaluator_names: [org],
    models_count: 15, model_results, leaderboard_rows,
  }));
  await assert.rejects(swiss.fetch(), /revision changed/);
  assert.equal(request.mock.callCount(), 1);
});

test('SIGHT-Bench rejects a replacement Results table even if another section quotes the old heading', () => {
  const heading = 'SIGHT-Bench Leaderboard\n## Results\n';
  const grid = '|Model / configuration|GC|SC|VA|WF|TN|Overall|\n|A|1|1|1|1|1|1|';
  assert.throws(() => sightResults(heading + grid, ''), /Missing SIGHT-Bench leaderboard/);
  assert.throws(() => sightResults(heading + '## Results\n' + grid, ''), /Missing SIGHT-Bench leaderboard/);
});
