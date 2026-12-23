import assert from 'node:assert/strict';
import test from 'node:test';
import type { MeasureTables } from '../src/lib/measure-tables.ts';
import { dataPath, readJson } from './lib/util.ts';

const tables = readJson<MeasureTables>(dataPath('measure-tables.json'));
const track = (name: string) => tables['medbench-opencompass-' + name];

test('MedBench tracks that ran in parallel do not retire each other', () => {
  const records = readJson<{ id: string; family?: string; released?: string }[]>(dataPath('benchmarks.json'));
  const seen = new Set<string>();
  for (const editions of [
    ['', '-2', '-3', '-4', '-5'],
    ['-v5-llm', '-v6-llm'],
    ['-v4-agent', '-v5-agent'],
    ['-v4-multimodal', '-v5-omni', '-v6-omni'],
    ['-v5-atomic', '-v6-atomic'],
  ]) {
    const entries = editions.map(e => records.find(b => b.id === 'medbench-opencompass' + e));
    const family = entries[0]?.family;
    assert(family && !seen.has(family));
    seen.add(family);
    let previous = '';
    for (const entry of entries) {
      assert(entry && entry.family === family && entry.released && entry.released > previous);
      previous = entry.released;
    }
  }
});

test('MedBench historical tracks keep the publisher’s periods, columns and self-tests separate', () => {
  let cells = 0, zeros = 0, december = 0;
  for (const [name, period, genre, width, ranked, submitted, linked] of [
    ['v4-agent', 5, 2, 21, 20, 2, 3],
    ['v4-multimodal', 6, 3, 14, 20, 2, 3],
    ['v5-agent', 8, 2, 17, 24, 19, 4],
    ['v5-omni', 9, 3, 16, 21, 9, 6],
    ['v5-atomic', 10, 4, 5, 12, 0, 3],
  ] as const) {
    const [version, kind] = name.split('-');
    const group = track(name);
    assert.equal(group.length, submitted ? 2 : 1);
    for (const [i, table] of group.entries()) {
      assert.equal(table.key, kind + '-' + version + (i ? '-self-test' : '-leaderboard'));
      assert(table.locator.includes('period ' + period + ' (' + version + ')'));
      assert(table.locator.endsWith('genre=' + genre + ' · evaluationType=' + (i + 1)));
      assert.equal(table.columns.length, width);
      assert.equal(table.columns[0].name, 'Overall Score');
      assert.deepEqual(table.columns, group[0].columns);
      assert(table.columns.every(c => c.kind === 'score' && c.unit === 'score' && c.better === 'higher'));
      assert.equal(table.rows.length, i ? submitted : ranked);
      assert.equal(table.rows.filter(r => r.model).length, i ? 0 : linked);
      for (const r of table.rows) {
        assert.equal(r.values.length, width);
        assert(r.values.every(Number.isFinite));
        assert.match(r.setting ?? '', / · \d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
        if (r.setting?.includes(' · 2026-12-')) {
          assert.equal(version, 'v5');
          december++;
        }
        cells += r.values.length;
        zeros += r.values.filter(v => v === 0).length;
      }
    }
  }
  assert.deepEqual({ cells, zeros, december }, { cells: 2041, zeros: 5, december: 23 });
});

test('MedBench retains distinct sizes, tied totals and the publisher’s 3D column order', () => {
  const repeat = track('v5-atomic')[0].rows.filter(r => r.label === '普陀健康-智能小普');
  assert.deepEqual(repeat.map(r => [r.setting, r.values[0]]), [
    ['35B · 2026-12-19 23:57:07', 75.4], ['27B · 2026-12-15 20:11:57', 51.9],
  ]);
  const wise = track('v4-agent')[0].rows.filter(r => r.label.startsWith('WiseDiag'));
  assert.deepEqual(wise.map(r => [r.label, r.values[0]]), [['WiseDiag-v2', 95.7], ['WiseDiag v2', 94.3]]);
  const omni = track('v5-omni')[0];
  const tie = omni.rows.filter(r => r.values[0] === 52);
  assert.deepEqual(tie.map(r => r.label), ['Gemini-3.5-Flash', '普陀健康-智能小普']);
  assert.deepEqual(omni.columns.slice(10, 13).map(c => c.name), ['MedSeqIm', 'Med3DVQA', 'MedDiffDx']);
  assert.deepEqual(tie[0].values.slice(10, 13), [42.4, 45.1, 63]);
});
