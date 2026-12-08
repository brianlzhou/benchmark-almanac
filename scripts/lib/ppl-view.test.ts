// The perplexity page's data and math (data/perplexity.json, src/lib/ppl-view.ts): the records the numbers point at,
// the correlations the page reports, the URL and the reader's own estimate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compute, estimateFor, readState, writeState, spearman, proxyOf, scaleFor, type PplData, type State } from '../../src/lib/ppl-view.ts';

const data = JSON.parse(readFileSync(new URL('../../data/perplexity.json', import.meta.url), 'utf8')) as PplData;
const models = new Map((JSON.parse(readFileSync(new URL('../../data/models.json', import.meta.url), 'utf8')) as { id: string; lab?: string }[]).map((m) => [m.id, m]));
const benches = new Set((JSON.parse(readFileSync(new URL('../../data/benchmarks.json', import.meta.url), 'utf8')) as { id: string }[]).map((b) => b.id));
const all: State = { on: data.proxy.tests.map(() => true), fit: 'log', scale: 'openai' };

test('every model and benchmark the data names has a record, from the right lab', () => {
  for (const d of data.disclosed)
    for (const p of d.points)
      for (const m of p.models ?? []) {
        assert.ok(models.has(m), `${p.label}: no model ${m}`);
        assert.equal(models.get(m)!.lab, d.lab, `${m} is not ${d.lab}'s`);
      }
  for (const r of data.proxy.runs) {
    assert.ok(models.has(r.model), `no model ${r.model}`);
    assert.equal(models.get(r.model)!.lab, r.lab, `${r.model} is not ${r.lab}'s`);
    assert.equal(r.scores.length, data.proxy.tests.length, `${r.name} needs a score per test`);
    for (const v of r.scores) assert.ok(v > 0 && v <= 100, `${r.name}: ${v}`);
  }
  for (const t of data.proxy.tests) assert.ok(benches.has(t.benchmark), `no benchmark ${t.benchmark}`);
  assert.equal(new Set(data.proxy.runs.map((r) => r.model)).size, data.proxy.runs.length, 'a model runs once');
});

test('the six-test averages match the ones Mercor printed', () => {
  // the post's bar chart of averages, to one decimal
  const printed: Record<string, number> = { 'claude-fable-5-2': 90.4, 'gemini-4-neon': 85.8, 'gpt-6-2-astra': 85.5, 'gpt-5-5': 75.8, 'gpt-4-1': 48.1, 'claude-haiku-4-5': 37.9 };
  for (const [m, v] of Object.entries(printed)) {
    const r = data.proxy.runs.find((x) => x.model === m)!;
    assert.ok(Math.abs(proxyOf(r.scores, all.on)! - v) < 0.051, `${m}: ${proxyOf(r.scores, all.on)} against ${v}`);
  }
});

test('the average tracks both labs, the way the page says', () => {
  const r = compute(data, all);
  // Mercor reported a rank correlation of -0.98 on OpenAI's nine points
  assert.equal(r.scales.openai!.refs.length, 9);
  assert.equal(Math.round(r.scales.openai!.rho * 100) / 100, -0.98);
  assert.equal(r.scales.anthropic!.refs.length, 7);
  assert.ok(r.scales.anthropic!.rho < -0.98);
  // a pair of OpenAI products that share one published value counts once, at their average
  const pair = r.scales.openai!.refs.find((x) => x.p.label === 'GPT-4.1 / o3')!;
  assert.equal(pair.runs.length, 2);
  assert.ok(Math.abs(pair.x - (48.1 + 69.1) / 2) < 0.06);
});

test('published values show as published, and every run gets a row', () => {
  const r = compute(data, all);
  assert.equal(r.rows.length, data.proxy.runs.length);
  assert.equal(r.rows.find((x) => x.run.model === 'gpt-6-2-astra')!.published, 0.761);
  assert.equal(r.rows.find((x) => x.run.model === 'o3')!.published, 0.902);
  assert.equal(r.rows.find((x) => x.run.model === 'claude-fable-5-2')!.published, null);
  const a = compute(data, { ...all, scale: 'anthropic' });
  assert.equal(a.rows.find((x) => x.run.model === 'claude-fable-5-2')!.published, 0.237);
  // lowest loss first
  const shown = r.rows.map((x) => x.published ?? x.estimate);
  for (let i = 1; i < shown.length; i++) assert.ok(shown[i] >= shown[i - 1]);
});

test('the reader’s own scores give the same estimate as a run with those scores', () => {
  const run = data.proxy.runs.find((x) => x.model === 'gemini-4-neon')!;
  const e = estimateFor(data, all, run.scores)!;
  const row = compute(data, all).rows.find((x) => x.run.model === run.model)!;
  assert.ok(Math.abs(e.scales[0]!.value - row.estimate) < 1e-12);
  // blanks drop out, and the line is refit on the tests that are left
  const four = estimateFor(data, all, [...run.scores.slice(0, 4), null, null])!;
  assert.equal(four.k, 4);
  const sc = scaleFor(data, data.disclosed[0], { ...all, on: [true, true, true, true, false, false] })!;
  assert.ok(Math.abs(four.scales[0]!.value - sc.at(four.proxy)) < 1e-12);
  assert.equal(estimateFor(data, all, [null, null, null, null, null, null]), null);
});

test('ties share their rank', () => {
  assert.equal(spearman([1, 2, 3], [3, 2, 1]), -1);
  assert.ok(Math.abs(spearman([1, 2, 2, 4], [1, 2, 2, 4]) - 1) < 1e-12);
});

test('the URL keeps the picks, and never turns every test off', () => {
  const st: State = { on: [true, true, true, true, false, false], fit: 'line', scale: 'anthropic' };
  const q = writeState(st, all);
  assert.equal(q, '?off=4,5&fit=line&scale=anthropic');
  assert.deepEqual(readState(q, all), st);
  assert.equal(writeState(all, all), '');
  assert.deepEqual(readState('?off=0,1,2,3,4,5', all).on, all.on);
  assert.deepEqual(readState('?fit=cubic&scale=xai', all), all);
});
