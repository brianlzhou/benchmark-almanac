import assert from 'node:assert/strict';
import test from 'node:test';
import { benchmarkScore, preserveWorldAa, worldAaRows, worldIndex } from './worldaa.ts';

test('WorldAA normalizes each observed field on its own scale before averaging', () => {
  const metrics = [{ key: 'a', max: 5 }, { key: 'b', max: 10 }];
  assert.equal(benchmarkScore(metrics, { a: 1, b: 7, unrelated: 100 }), 45);
  assert.equal(benchmarkScore(metrics, { b: 7 }), 70);
  assert.equal(benchmarkScore(metrics, { a: 0, b: 7 }), 35);
  assert.throws(() => benchmarkScore(metrics, { unrelated: 1 }), /empty benchmark/);
  for (const a of [NaN, Infinity, -1, 5.1]) assert.throws(() => benchmarkScore(metrics, { a }), /scale/);
  assert.throws(() => benchmarkScore([{ key: 'a', max: Infinity }], { a: 5 }), /scale/);
});

const inputs = [20, 40, 60, 80].map((score, i) => ({ column: String(i), tier: 'T1', score, weight: i + 1 }));

test('WorldAA applies both denominators and combines before rounding', () => {
  assert.deepEqual(worldIndex(inputs, 20), { specialization: 60, versatility: 30, balanced: 45 });
  assert.deepEqual(worldIndex(inputs, 10), { specialization: 60, versatility: 60, balanced: 60 });
  const odd = worldIndex(inputs, 17);
  assert.equal(odd.balanced, (60 + 600 / 17) / 2);
  assert.equal(odd.versatility, 35.3);
});

test('WorldAA rejects insufficient coverage, duplicate columns and invalid weights', () => {
  assert.throws(() => worldIndex(inputs.slice(1), 10), /coverage/);
  assert.throws(() => worldIndex([...inputs, inputs[0]], 20), /coverage/);
  for (const weight of [NaN, -1, Infinity, 0]) {
    assert.throws(() => worldIndex([{ ...inputs[0], weight }, ...inputs.slice(1)], 20), /coverage/);
  }
  for (const total of [9, NaN, Infinity]) assert.throws(() => worldIndex(inputs, total), /coverage/);
});

test('WorldAA requires the public homepage and a unique embedded ranking', () => {
  const page = '<title>WorldAA · Artificial Analysis</title>const MW_RANKED={}';
  assert.throws(() => worldAaRows(page, ''), /source/);
  const home = '<section id="leaderboard">Overall Model Leaderboard</section>';
  assert.throws(() => worldAaRows(page + page, home), /MW_RANKED/);
});

test('WorldAA keeps newer entrants and every previously stored measure', () => {
  const row = { model: 'Example', setting: 'Balanced', score: 45, metrics: { measured: 9, T1: 30 } };
  const old: Parameters<typeof preserveWorldAa>[1] = {
    rows: [['worldaa', 'example', 'Balanced', null, 45, null, null, null, { measured: 9, T1: 30 }]],
    others: [['worldaa', 'New entrant', 'Balanced', null, 40, null, null, null, { measured: 5 }]],
  };
  const other = { model: 'New entrant', setting: 'Balanced', score: 40, metrics: { measured: 5 } };
  const resolve = (s: string) => s === 'Example' ? 'example' : undefined;
  assert.deepEqual(preserveWorldAa([row, other], old, resolve), [row, other]);
  assert.throws(() => preserveWorldAa([row], old, resolve), /participants/);
  assert.throws(() => preserveWorldAa([other], old, resolve), /participants/);
  assert.throws(() => preserveWorldAa([row, { ...other, score: 41 }], old, resolve), /scores/);
  assert.throws(() => preserveWorldAa([{ ...row, metrics: { measured: 9 } }, other], old, resolve), /scores/);
  assert.throws(() => preserveWorldAa([row, other], old, () => 'example'), /duplicate/);
});
