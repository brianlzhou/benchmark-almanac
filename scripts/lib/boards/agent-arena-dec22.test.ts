import assert from 'node:assert/strict';
import test from 'node:test';
import { dataPath, readJson } from '../util.ts';
import { indexParticipants } from '../../../src/lib/measure-participants.ts';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';

const tables = readJson<MeasureTables>(dataPath('measure-tables.json'));
const fixed = Object.fromEntries(['agent-arena', 'agent-arena-index'].map(id =>
  [id, tables[id].filter(t => t.key.endsWith('-2026-12-22'))]));
const all = Object.values(fixed).flat();

test('the December 22 release keeps each published category and its observation count', () => {
  assert.deepEqual(fixed['agent-arena'].map(t => t.rows.length), [80, 84, 84, 84]);
  assert.deepEqual(fixed['agent-arena-index'].map(t => t.rows.length), [80, 74, 80, 80, 84, 84, 84, 84, 80, 71, 80, 80]);
  const cells = all.flatMap(t => t.rows.flatMap(r => r.values));
  assert.equal(cells.filter(Number.isFinite).length, 6955);
  assert.equal(cells.filter(x => x === null).length, 2);
  for (const t of all) {
    assert.match(t.source, /\/f75317c18490a8c9b37ec514b6812d2223fb4f00\/agent/);
    assert(t.rows.every(r => r.model));
    assert.equal(t.columns.some(c => /raw|efficiency rate/i.test(c.name)), false);
    for (const [i,r] of t.rows.entries()) {
      const [score, low, high, rank] = r.values;
      assert.equal(rank, i + 1);
      assert(low !== null && high !== null && score !== null && low <= score && score <= high);
    }
  }
});

test('the December 22 rows identify the full Spark model and keep all six source labels', () => {
  const rows = all.flatMap(t => t.rows);
  for (const [label, model, count] of [
    ['Inkling', 'inkling', 14],
    ['Inkling-Small', 'inkling-small', 15],
    ['Inkling 2 Small', 'inkling-2-small', 16],
    ['Inkling 2 Mini', 'inkling-2-mini', 16],
    ['Gemini 3.1 Pro Preview', 'gemini-3-1-pro', 14],
    ['Spark-X2.6', 'spark-x2-6', 16],
  ] as const) {
    const matches = rows.filter(r => r.label === label);
    assert.equal(matches.length, count);
    assert(matches.every(r => r.model === model && r.setting === undefined));
  }
  assert(!rows.some(r => r.model === 'spark-x2-6-4b'));
});

test('the two dated Flash results retain their own source score and setting', () => {
  const index = indexParticipants(fixed);
  for (const [version, share, score] of [['1017', 0.004799330997662617, 1103.0229998943155],
    ['1214', 0.05563727883266767, 1153.8609477293207]] as const) {
    const model = 'deepseek-v4-1-flash-' + version;
    const studies = index.model.get(model)!;
    for (const [id, expected] of [['agent-arena', share], ['agent-arena-index', score]] as const) {
      const table = fixed[id][0];
      const rows = studies.find(study => study.table === table)!.entries;
      assert.equal(rows.length, 1);
      assert.equal(rows[0].row.setting, 'max');
      assert.equal(rows[0].row.label, 'DeepSeek-V4.1-Flash-2026' + version);
      assert.equal(rows[0].row.values[0], expected);
    }
  }
  assert(!index.model.has('deepseek-v4-1-flash'));
});

test('the next Arena release keeps both dates, both Flash models and the new Opus settings', () => {
  const day = Object.fromEntries(Object.keys(fixed).map(id =>
    [id, tables[id].filter(t => t.key.endsWith('-2026-12-23'))]));
  assert.deepEqual(day['agent-arena'].map(t => t.rows.length), [81, 83, 83, 83]);
  assert.deepEqual(day['agent-arena-index'].map(t => t.rows.length), [81, 75, 81, 81, 83, 83, 83, 83, 81, 72, 81, 81]);
  const release = Object.values(day).flat();
  const cells = release.flatMap(t => t.rows.flatMap(r => r.values));
  assert.equal(cells.filter(Number.isFinite).length, 6965);
  assert.equal(cells.filter(x => x === null).length, 2);
  const index = indexParticipants(day);
  for (const [model, setting, rank, share, score] of [
    ['deepseek-v4-1-flash-1017', 'max', 40, 0.0031072848741304305, 1102.8139718584382],
    ['deepseek-v4-1-flash-1214', 'max', 30, 0.05411167519887275, 1153.8183621831804],
    ['claude-opus-5-6', 'high', 4, 0.2650045395997397, 1364.7112265840474],
  ] as const) {
    const studies = index.model.get(model)!;
    assert.equal(studies.length, 16);
    assert(studies.every(s => s.entries.length === 1 && s.entries[0].row.setting === setting));
    for (const [id, value] of [['agent-arena', share], ['agent-arena-index', score]] as const) {
      const entry = day[id][0].rows[rank - 1];
      assert.equal(entry.model, model);
      assert.equal(entry.values[0], value);
      assert.equal(entry.values[3], rank);
    }
  }
  assert(!all.some(t => t.rows.some(r => r.model === 'claude-opus-5-6')));
  for (const t of release) {
    assert.match(t.source, /\/05c3ac2c66f3a2cfba56b99dcec7895f549cbca7\/agent/);
    assert(t.rows.every(r => r.model));
    for (const [i, r] of t.rows.entries()) {
      const [score, low, high, rank] = r.values;
      assert.equal(rank, i + 1);
      assert(low !== null && high !== null && score !== null && low <= score && score <= high);
    }
  }
});
