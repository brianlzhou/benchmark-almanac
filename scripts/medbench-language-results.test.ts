import assert from 'node:assert/strict';
import test from 'node:test';
import { dataPath, readJson } from './lib/util.ts';
import type { MeasureTables } from '../src/lib/measure-tables.ts';

const tables = readJson<MeasureTables>(dataPath('measure-tables.json'));
function study(period: number, key: string) {
  const matches = tables['medbench-opencompass-' + period].filter(t => t.key === key + '-v' + period);
  assert.equal(matches.length, 1);
  return matches[0];
}

test('MedBench keeps the official and submitted dataset scores separate from language self-tests', () => {
  for (const [v, submitted, official, self, width] of [[2, 16, 4, 69, 20], [3, 4, 15, 86, 22], [4, 0, 0, 56, 36]]) {
    const check = study(v, 'self-test');
    assert.equal(check.rows.length, self);
    assert.equal(check.columns.length, width + 6);
    assert.equal(check.columns[0].name, 'Overall Score');
    assert(check.rows.every(row => !row.model && row.values.every(Number.isFinite)));
    assert.equal(new Set(check.rows.map(r => JSON.stringify([r.label, r.setting]))).size, self);
    if (v === 4) continue;
    for (const [key, count] of [['language-datasets', submitted], ['official-language-datasets', official]] as const) {
      const ranked = study(v, key);
      assert.equal(ranked.rows.length, count);
      assert.deepEqual(ranked.columns.map(c => c.name), check.columns.slice(6).map(c => c.name));
      assert.equal(ranked.columns[0].name, 'Med-Exam');
      assert(ranked.columns.every(c => c.unit === 'score' && c.better === 'higher'));
    }
  }
});

test('MedBench v3 links the 22 dataset scores for the same August Grok-2 release as the overall result', () => {
  const matches = study(3, 'official-language-datasets').rows.filter(r => r.label === 'Grok-2');
  assert.equal(matches.length, 1);
  assert.equal(matches[0].model, 'grok-2-aug-2024');
  assert.equal(matches[0].setting, 'N/A · 2025-08-13 04:34:49');
  assert.equal(matches[0].values.length, 22);
});

test('MedBench publishes normalized scores above 100 and explicit zeros', () => {
  const second = study(2, 'self-test');
  const third = study(3, 'self-test');
  const fourth = study(4, 'self-test');
  assert.equal(Math.max(...second.rows.flatMap(r => r.values.map(Number))), 133.2);
  assert.equal(third.rows.filter(r => Number(r.values[0]) > 100).length, 3);
  assert.equal(third.columns.at(-1)?.name, 'CriID');
  assert.equal(fourth.rows.flatMap(r => r.values).filter(x => x === 0).length, 160);
});
