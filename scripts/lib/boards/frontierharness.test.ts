import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frontierResults, type FrontierFeed } from '../../leaderboards/frontierharness-eval-v1-1.ts';

function sample(): FrontierFeed {
  const data: FrontierFeed = {
    complete: true,
    attempts: 4,
    settings: { dataset: 'frontier-harness-eval@v1.1.0' },
    models: ['GLM-5.3', 'GLM-5.3-Flash', 'DeepSeek-V4.1-Flash-1017', 'Muse Spark Open', 'Kimi-K3'].map((label) => ({
      label,
      provider: 'baseten',
      effort: 'max',
    })),
    harnesses: Array.from({ length: 22 }, (_, i) => ({ id: 'h' + i, version: '1.2', label: 'Harness ' + i })),
    tasks: Array.from({ length: 62 }, (_, i) => ({ name: 'T' + i, subset: i < 45 ? 'tb21' : 'tb4' })),
    outcomes: ['pass', 'fail', 'timeout', 'infra'],
    finished_fields: [
      'task',
      'harness',
      'model',
      'attempt',
      'outcome',
      'cost_usd',
      'input_tokens',
      'cached_tokens',
      'run_seconds',
      'lookup',
    ],
    finished: [],
  };
  for (let h = 0; h < 22; h++)
    for (let m = 0; m < 5; m++)
      for (let t = 0; t < 62; t++)
        for (let a = 1; a <= 4; a++)
          data.finished.push([t, h, m, a, a === 4 ? 2 : 0, t === 0 ? (a === 1 ? 63 : null) : 1, 100, 25, 12, a === 3 ? 1 : 0]);
  return data;
}

test('Runta pools configurations separately, weights each task equally, and counts audited passes as failures', () => {
  const { rows, parts } = frontierResults(sample());
  assert.equal(rows.length, 132);
  assert.equal(Object.keys(parts).length, 62);
  const configs = rows.filter((r) => r.models);
  assert.equal(configs.length, 22);
  assert.equal(configs[0].models?.length, 5);
  assert.equal(configs[0].metrics?.attempts, 1240);
  assert.equal(configs[0].metrics?.priced, 1225);
  const single = rows[0];
  assert.equal(single.model, 'GLM-5.3');
  assert.equal(single.metrics?.attempts, 248);
  assert.equal(single.metrics?.flagged, 62);
  assert.equal(single.metrics?.timeouts, 62);
  assert.equal(single.metrics?.task01, 50);
  assert.equal(single.metrics?.cacheHit, 25);
  assert.equal(single.score, 50);
  assert.equal(single.cost, 2);
  assert.equal(single.metrics?.timePerPass, 24);
  assert.equal(single.metrics?.costPerPass, 4);
});

test('Runta rejects missing, doubled and altered trials before refreshing the leaderboard', () => {
  const f = sample();
  f.finished[0] = f.finished[1];
  assert.throws(() => frontierResults(f), /duplicate/);
  f.finished[0] = [...f.finished[1]];
  f.finished[0][3] = 1;
  for (const [col, value] of [
    [4, 3],
    [5, -1],
    [6, 0],
    [7, 101],
    [8, NaN],
    [9, 3],
  ]) {
    const prev = f.finished[0][col];
    f.finished[0][col] = value;
    assert.throws(() => frontierResults(f), /FrontierHarness/);
    f.finished[0][col] = prev;
  }
  assert.throws(() => frontierResults({ ...f, complete: false }), /incomplete/);
  f.finished.pop();
  assert.throws(() => frontierResults(f), /incomplete/);
  f.models[0].label = 'GLM-5.3-Flash';
  assert.throws(() => frontierResults(f), /model setup/);
});
