import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { makeResolver } from '../models.ts';
import { checkMeasureTables } from '../../../src/lib/measure-tables.ts';
import { flawBenchTables, readFlawBench } from './flawbench.ts';

const grids: string[][][] = JSON.parse(readFileSync(new URL('./flawbench.tables.json', import.meta.url), 'utf8'));
const day = '2026-12-23';
const resolve = makeResolver();
const lookup = (s: string) => resolve(s, '2026-12-18')?.id;
const result = flawBenchTables(grids, lookup, day);
const [main, audit, total, refs, other, patterns, lengths, short, tierA, control] = result.flawbench;

test('FlawBench keeps descriptive statistics, with no headline or preferred direction', () => {
  const models = new Set(main.rows.flatMap(r => r.model ? [r.model] : []));
  checkMeasureTables(result, new Set(['flawbench']), models);
  assert.equal(models.size, 12);
  assert.deepEqual(result.flawbench.map(t => t.rows.length), [14, 9, 1, 9, 4, 4, 2, 1, 1, 1]);
  assert.ok(result.flawbench.every(t => t.descriptive && t.columns.every(c => c.kind === 'stat' && c.better === null)));
  assert.deepEqual(main.rows[5].values, [28.7, 69, 8.2, 5, 35.8, 64]);
  assert.deepEqual(main.rows.filter(r => !r.model).map(r => r.label), ['ERNIE 5.5 Flash', 'Hunyuan hy4']);
  for (const table of [main, audit, refs]) {
    for (const suffix of ['1017', '1214']) {
      assert.equal(table.rows.find(r => r.label.endsWith('(' + suffix + ')'))?.model, 'deepseek-v4-1-flash-' + suffix);
    }
  }
});

test('Separate denominators and original precision survive extraction', () => {
  assert.deepEqual(total.rows[0].values, [475, 638, 74.5]);
  assert.ok(audit.rows.every(r => r.values[1] === main.rows.find(p => p.label === r.label)?.values[1]));
  assert.deepEqual(refs.rows[5].values, [185, 77.1, 6, 2.5, 28, 70]);
  assert.deepEqual(other.rows.map(r => r.values), [[26,46,56.5], [12,39,30.8], [23,130,17.7], [11,223,4.9]]);
  assert.deepEqual(patterns.rows.flatMap(r => r.values), [85.9,83.8,67.8,30.5]);
  assert.deepEqual(lengths.rows[1].values, [1.78,1.15,3.52]);
  assert.deepEqual(short.rows[0].values, [0,638]);
  assert.deepEqual(tierA.rows[0].values, [8,29,19,90]);
  assert.deepEqual(control.rows[0].values, [187,223,83.9]);
});

test('Report edits, changed cells, wrong model IDs and bad dates stop the reader', () => {
  assert.throws(() => readFlawBench('<html/>', lookup, day), /report/);
  for (const [t, r, c] of [[0,0,4], [0,6,2], [1,10,1], [2,2,0], [3,4,1]]) {
    const changed = structuredClone(grids);
    changed[t][r][c] += '0';
    assert.throws(() => flawBenchTables(changed, lookup, day), /tables/);
  }
  assert.throws(() => flawBenchTables(grids.slice(1), lookup, day), /tables/);
  assert.throws(() => flawBenchTables(grids, name => name.includes('1214') ? 'deepseek-v4-1-flash-1017' : lookup(name), day), /attribution/);
  for (const d of ['2026-12-17', '2026-12-32', '2027-02-29', '']) {
    assert.throws(() => flawBenchTables(grids, lookup, d), /retrieval/);
  }
});
