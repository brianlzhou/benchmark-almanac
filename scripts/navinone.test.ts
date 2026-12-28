import assert from 'node:assert/strict';
import test from 'node:test';
import { dataPath, readJson } from './lib/util.ts';
import type { MeasureTables } from '../src/lib/measure-tables.ts';

const study = readJson<MeasureTables>(dataPath('measure-tables.json'))['lhpr-vln'];
const inTable = (key: string) => study.find(t => t.key === 'navinone-' + key)!;

test('NavInOne keeps the original test and the visible-target subset separate', () => {
  const full = inTable('full');
  const visible = inTable('visible');
  assert.equal(full.rows.length, 9);
  assert.equal(visible.rows.length, 11);
  assert.deepEqual(full.rows.find(r => r.model === 'navinone-8b')?.values, [7.8, 28.07, 21.32, 21.17]);
  assert.deepEqual(visible.rows.find(r => r.model === 'navinone-8b')?.values, [11.4, 31.63, 25.77, 27.2]);
  assert.ok(full.rows.every(r => r.model !== 'gpt-5-6-sol' && r.model !== 'claude-opus-5'));
});

test('NavInOne leaves untested capabilities blank and separates call latency from elapsed time', () => {
  const training = inTable('training');
  assert.equal(training.rows.flatMap(r => r.values).filter(v => v === null).length, 9);
  const runtime = inTable('runtime');
  assert.ok(runtime.columns.every(c => c.kind === 'stat'));
  assert.equal(runtime.columns[0].unit, 'seconds per call');
  assert.equal(runtime.columns[3].unit, 'minutes per episode');
  assert.deepEqual(runtime.rows.find(r => r.model === 'navinone-8b')?.values, [1.142, 632.67, 12.04, 29.2]);
});
