import assert from 'node:assert/strict';
import { test } from 'node:test';
import { speechLabels, speechRows } from './boards/cekura-speech.ts';

// Aggregate examples from Cekura Bench, CK-Synthetic-Task and CK-Task, CC BY 4.0.
// https://benchmarks.cekura.ai/about · https://creativecommons.org/licenses/by/4.0/
const model = { id: 'grok-realtime-3', name: 'Grok Voice 3.0', setting: 'Reasoning high' };
const pooled = {
  model: model.id, suite: 'all', scenarios: 82, runs: 246, passAll: { overall: 67 },
  overallPass: 213, taskPass: 239, latencyP50Ms: 1340, latencyP90Ms: 1620,
  costPublished: true, costPerCallUsd: 0.1368, costPerMinuteUsd: 0.08,
};
const input = { generatedAt: '2026-11-03', models: [model], results: [pooled] };

test('Cekura separates scenario reliability from call rates and keeps independent price units', () => {
  const [row] = speechRows('agent', { ...input, results: [pooled, { ...pooled, suite: 'appointments' }] });
  assert.equal(row.score, 100 * 67 / 82);
  assert.equal(row.date, undefined);
  assert.equal(row.cost, 0.1368);
  assert.equal(row.metrics?.costPerMinuteUsd, 0.08);
  assert.equal(row.metrics?.passAt1, 100 * 213 / 246);
  assert.equal(row.metrics?.taskSuccessPercent, 100 * 239 / 246);
  assert.equal(row.metrics?.latency, 1.34);
  assert.equal(row.metrics?.responseP90Ms, 1620);
  assert.equal(speechLabels('agent').chart?.x.key, 'latency');
  assert.equal(speechLabels('agent').chart?.y.key, 'score');
  assert.equal(speechLabels('agent').stats?.passAt1.name, 'Success rate');
  const [minuteOnly] = speechRows('agent', { ...input, results: [{ ...pooled, costPublished: false }] });
  assert.equal(minuteOnly.cost, undefined);
  assert.equal(minuteOnly.metrics?.costPerMinuteUsd, 0.08);
});

test('Cekura retains only the synthetic Pass³ interval and distinguishes Elo on Real', () => {
  const intervals = { overall: { passAll: [0.75, 0.9] } };
  const [a] = speechRows('agent', { ...input, results: [{ ...pooled, intervals }] });
  assert.deepEqual([a.low, a.high], [75, 90]);
  const [r] = speechRows('real', { ...input, results: [{ ...pooled, intervals, scenarios: 70, runs: 210,
    passAll: { overall: 34 }, overallPass: 142, taskPass: 160, elo: 1163, latencyP50Ms: 1600, latencyP90Ms: 1940 }] });
  assert.equal(r.score, 100 * 34 / 70);
  assert.equal(r.metrics?.elo, 1163);
  assert.equal(r.metrics?.taskSuccessPercent, 100 * 160 / 210);
  assert.deepEqual([r.low, r.high, r.date], [undefined, undefined, undefined]);
  assert.equal(speechLabels('real').chart, undefined);
});

test('Cekura rejects incomplete, conflicting and malformed pooled results', () => {
  for (const changes of [
    { runs: 245 }, { scenarios: 0 }, { overallPass: 200 }, { overallPass: 246 },
    { taskPass: 247 }, { taskPass: 1.5 }, { model: 'unknown' }, { passAll: { overall: 83 } },
    { latencyP50Ms: -1 }, { latencyP90Ms: 800 }, { latencyP95Ms: NaN },
    { costPerMinuteUsd: -1 }, { costPerCallUsd: Infinity }, { suite: 'booking' },
    { intervals: { overall: { passAll: [0.3, 0.6] } } },
  ]) assert.throws(() => speechRows('agent', { ...input, results: [{ ...pooled, ...changes }] }), /Cekura/);
  assert.throws(() => speechRows('agent', { ...input, results: [pooled, pooled] }), /duplicate/);
  assert.throws(() => speechRows('agent', { ...input, models: [model, model] }), /model/);
  assert.throws(() => speechRows('agent', { ...input, repeats: 2 }), /repeat/);
  assert.throws(() => speechRows('agent', { ...input, models: [model, { ...model, id: 'copy' }],
    results: [pooled, { ...pooled, model: 'copy' }] }), /Duplicate/);
  assert.throws(() => speechRows('real', input), /case/);
});
