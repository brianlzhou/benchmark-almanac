import assert from 'node:assert/strict';
import test from 'node:test';
import { hispaceParts, hispaceResult, hispaceTables, readHispace } from './hispace.ts';

const entry = {
  model: 'Qwen3.5-4B', group: 'Qwen3.5', think: true, variant: false, avg: 0,
  tasks: [-2, 0, 2.5, ...Array<number>(13).fill(0)],
};

test('HiSpace keeps the published signed scores and real zeros in task order', () => {
  const row = hispaceResult(entry);
  assert.equal(row.score, 0);
  assert.deepEqual(Object.keys(row.metrics!), Object.keys(hispaceParts));
  assert.deepEqual(Object.values(row.metrics!), entry.tasks);
  assert.equal(row.metrics?.A1, -2);
  assert.equal(row.metrics?.A2, 0);
  assert.notEqual(entry.tasks.reduce((a, b) => a + b) / 16, row.score);
  assert.equal(hispaceResult({ ...entry, think: false }).setting, 'Direct answer');
  assert.equal(hispaceResult({ ...entry, group: 'Proprietary' }).setting, 'Thinking · high reasoning effort');
  assert.equal(hispaceResult({ ...entry, model: 'Qwen3.5-397B-A17B' }).setting, 'Thinking · FP8');
});

test('HiSpace rejects shifted tasks, missing values, false flags and incompatible averages', () => {
  for (const invalid of [
    { tasks: entry.tasks.slice(1) }, { tasks: entry.tasks.concat(0) },
    { tasks: [null as unknown as number, ...entry.tasks.slice(1)] },
    { tasks: [101, ...entry.tasks.slice(1)] }, { avg: 5 }, { avg: NaN }, { think: '1' as unknown as boolean },
  ]) assert.throws(() => hispaceResult({ ...entry, ...invalid }), /HiSpace: review/);
});

test('HiSpace keeps the controls and the human comparison apart from full video runs', () => {
  const direct = { ...entry, model: 'SpaceR (direct)', variant: true, think: false };
  const control = { ...direct, model: 'Qwen3.8-27B, text only' };
  const tables = hispaceTables({ rows: [], direct, control, subset: [83.6, 62.6] },
    s => s === 'Qwen3.8-27B' ? 'qwen-3-8-27b' : undefined, '2026-12-18');
  assert.deepEqual(tables.map(t => t.rows.length), [1, 1, 2]);
  assert.equal(tables[0].rows[0].setting, 'Direct answer');
  assert.equal(tables[1].rows[0].setting, 'Text only');
  assert.equal(tables[1].rows[0].model, 'qwen-3-8-27b');
  assert.deepEqual(tables[1].rows[0].values, [entry.avg, ...entry.tasks]);
  assert.deepEqual(tables[2].rows.map(r => r.values), [[83.6], [62.6]]);
  assert.equal('model' in tables[2].rows[0], false);
});

test('HiSpace rejects pages without a confirmed board before reading the data', async () => {
  let calls = 0;
  await assert.rejects(readHispace(async () => { calls++; return '<section id="leaderboard">Unavailable</section>'; }), /review board/);
  assert.equal(calls, 1);
});
