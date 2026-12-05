// Tests for keeping rows a source stops listing (scripts/lib/removed.ts): run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vanished, type StoredRow } from './removed.ts';

const row = (model: string, score: number, setting: string | null = null, info?: Record<string, unknown>): StoredRow =>
  info ? ['b', model, setting, null, score, '2026-01-01', null, null, null, info] : ['b', model, setting, null, score, '2026-01-01', null, null];
const opts = { today: '2026-12-05', seen: '2026-12-04' };

test('a row the new read leaves out is kept with the day it went missing and the last day it was seen', () => {
  const out = vanished({ rows: [row('a', 1), row('b', 2)], others: [] }, { rows: [row('a', 3)], others: [] }, opts);
  assert.equal(out.removed, 1);
  assert.deepEqual(out.rows, [['b', 'b', null, null, 2, '2026-01-01', null, null, null, { seen: '2026-12-04', removed: '2026-12-05' }]]);
});

test('a row already marked keeps its first dates', () => {
  const old = row('b', 2, null, { link: 'https://x.org/run', seen: '2026-10-01', removed: '2026-10-02' });
  const out = vanished({ rows: [old], others: [] }, { rows: [row('a', 3)], others: [] }, opts);
  assert.equal(out.removed, 0);
  assert.deepEqual(out.rows[0][9], { link: 'https://x.org/run', seen: '2026-10-01', removed: '2026-10-02' });
});

test('a row that comes back is replaced by the fresh one and counts as restored', () => {
  const old = row('b', 2, null, { seen: '2026-10-01', removed: '2026-10-02' });
  const out = vanished({ rows: [old], others: [] }, { rows: [row('b', 2.5)], others: [] }, opts);
  assert.deepEqual(out, { rows: [], others: [], removed: 0, restored: 1 });
});

test('the setting, the harness and the other source tell rows of one model apart', () => {
  const old = [row('a', 1, 'high'), row('a', 2, 'low'), ['b', 'a', null, 'Agent X', 3, null, null, null] as StoredRow, row('a', 4, null, { source: 'kaggle' })];
  const out = vanished({ rows: old, others: [] }, { rows: [row('a', 1, 'high')], others: [] }, opts);
  assert.deepEqual(out.rows.map((r) => [r[2], r[3], r[9]?.source ?? null]), [['low', null, null], [null, 'Agent X', null], [null, null, 'kaggle']]);
});

test('an unlisted entry that now names a model is not counted as removed', () => {
  const place = (name: string, setting: string | null) => (name === 'Model A (high)' ? { id: 'a', setting: setting ?? 'high' } : undefined);
  const out = vanished({ rows: [], others: [row('Model A (high)', 1), row('Gone Model', 2)] }, { rows: [row('a', 1, 'high')], others: [] }, { ...opts, place });
  assert.deepEqual(out.others.map((r) => r[1]), ['Gone Model']);
  assert.equal(out.removed, 1);
});

test('unlisted names and model ids never collide', () => {
  const out = vanished({ rows: [row('gpt', 1)], others: [row('gpt', 2)] }, { rows: [], others: [row('gpt', 2)] }, opts);
  assert.deepEqual(out.rows.map((r) => r[1]), ['gpt']);
  assert.equal(out.others.length, 0);
});
