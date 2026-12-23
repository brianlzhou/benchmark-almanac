import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refreshBoardTables } from './board-tables.ts';
import { caisExamTables, examNotes } from './boards/cais-exams.ts';
import type { CaisModel } from '../leaderboards/cais-text-capabilities-index.ts';
import type { MeasureTables } from '../../src/lib/measure-tables.ts';

const date = '2026-12-16';
const story: CaisModel = {
  name: 'Fable 5', id: 'claude-fable-5-high', provider: 'Anthropic',
  scores: { hle: 52.72, hle_calibration_error: 25.5, hle_diamond: 45.6 },
  scoreNotes: { hle: 'Claude Fable 5 refuses ~17.5% of the HLE dataset. Refused questions fall back to Opus-5.<br><br><b>Other Configs:</b><br>claude-fable-5-max: 57.92%<br>claude-fable-5-xhigh: 53.84%' },
};
function sample(): CaisModel[] {
  const example = Array.from({length: 75}, (_, i): CaisModel => ({
    name: 'Model ' + i, id: 'model-' + i + '-high', provider: 'Test',
    isTextOnlyModel: i === 0 ? true : i === 1 ? false : undefined,
    scores: { hle: i, hle_calibration_error: i < 70 ? i : null, hle_diamond: i < 69 ? i + 1 : null },
    scoreNotes: i < 2 ? { hle: '<b>Other Configs:</b><br>model-' + i + '-max: 99%' } : {},
  }));
  return [structuredClone(story), ...example];
}
const read = (rows: CaisModel[]) => caisExamTables(rows, () => 'registered', date);
test('CAIS isolates dashboard configurations, omissions, and fallback protocols from the two headline rankings', () => {
  const tables = read(sample());
  const [a, other] = tables['humanitys-last-exam'];
  const [d] = tables['hle-diamond'];
  assert.deepEqual([a.rows.length, other.rows.length, d.rows.length], [76, 4, 70]);
  assert.equal(a.columns[1].better, 'lower');
  assert.equal(a.rows.filter(r => r.values[1] !== null).length, 71);
  assert.deepEqual(a.rows.at(-1)?.values, [0, 0]);
  assert.deepEqual(a.rows[0].values, [74, null]);
  assert.equal(a.rows[0].setting, 'model-74-high');
  assert.match(a.rows.at(-1)!.setting!, /text-only model/);
  assert.match(a.rows.at(-2)!.setting!, /flag off/);
  assert.match(a.note!, /17.5%/);
  assert.deepEqual(a.rows.find(r => !r.model), {label:'Fable 5 + Opus 5', setting:'claude-fable-5-high', values:[52.72, 25.5]});
  assert.deepEqual(other.rows[0], {label:'Fable 5', setting:'claude-fable-5-max', values:[57.92]});
  assert.deepEqual(other.rows[1].values, [53.84]);
  assert.equal(other.columns.length, 1);
  assert.doesNotMatch(other.note ?? '', /17.5%/);
  assert.doesNotMatch(d.note ?? '', /17.5%/);
  assert.equal(d.rows.find(r => !r.model)?.label, 'Fable 5 (fallback unspecified)');
});

test('CAIS keeps Opus 5.6 fallback credit on Diamond separate from the original exam', () => {
  const note = 'Claude Opus 5.6 refuses ~7% of HLE-Diamond. Refused questions fall back to Opus 5.5 or Opus 5.';
  const opus: CaisModel = {
    name: 'Opus 5.6', id: 'claude-opus-5-6-high', provider: 'Anthropic',
    scores: { hle: 12.5, hle_diamond: 74.1 }, scoreNotes: { hle_diamond: note },
  };
  const tables = read([...sample(), opus]);
  const [diamond] = tables['hle-diamond'];
  assert.deepEqual(diamond.rows.find(r => r.setting === opus.id), {
    label: 'Opus 5.6 (fallback to Opus 5.5 or Opus 5)', setting: opus.id, values: [74.1],
  });
  assert.match(diamond.note!, /about 7% of HLE-Diamond/);
  assert.equal(tables['humanitys-last-exam'][0].rows.find(r => r.setting === opus.id)?.model, 'registered');
  for (const changed of ['', note.replace('7%', '8%'), note.replace('Opus 5.5 or ', '')]) {
    assert.throws(() => read([...sample(), { ...opus, scoreNotes: { hle_diamond: changed } }]), /CAIS note/);
  }
});

test('CAIS refuses a lost fallback, changed protocol, partial response, invalid score or overlapping settings', () => {
  const note = story.scoreNotes!.hle;
  for (const hle of [undefined, '', note.replace('Opus-5','Other'), note.replace('17.5','102'),
    note.replace('the HLE dataset', 'HLE-Diamond'), note.replace('5-max', '6-max'),
    note.replace('5-max','5-high'), note.replace('57.92','101'), note + '<br>unexpected']) {
    assert.throws(() => examNotes({ ...story, scoreNotes: hle === undefined ? undefined : { hle } }, 'hle'));
  }
  for (const change of [
    (rows: CaisModel[]) => rows.pop(),
    (rows: CaisModel[]) => rows[2].scores.hle = null,
    (rows: CaisModel[]) => rows[1].scores.hle_calibration_error = null,
    (rows: CaisModel[]) => rows[2].scores.hle_diamond = null,
    (rows: CaisModel[]) => rows[1].scoreNotes = {},
    (rows: CaisModel[]) => rows[2].scores.hle = Infinity,
    (rows: CaisModel[]) => rows[3].id = rows[2].id,
    (rows: CaisModel[]) => rows[0].scoreNotes!.hle = note.replace('5-max', '5-xhigh'),
  ]) {
    const rows = sample();
    change(rows);
    assert.throws(() => read(rows));
  }
});

const source: MeasureTables = { original: [{
  key: 'conditions', title: 'Example', condition: 'No tools', source: 'https://example.org/',
  locator: 'Dashboard', retrieved: '2026-12-15',
  columns: [{name:'Accuracy', definition:'Percent correct', unit:'%', better:'higher', kind:'score'},
    {name:'Error', definition:'Calibration', unit:'%', better:'lower', kind:'score'}],
  rows: [{label:'Model',model:'a',setting:'high',values:[0,4]}],
}] };
const manual = { ...source.original[0], key:'manual', rows:[{label:'Sample',values:[0,1]}] };
const raw = JSON.stringify({ original: [manual, ...source.original] }, null, 2).replace('            0,','            0.0,');
const sync = (s: string, t: MeasureTables) => refreshBoardTables(s, t, new Set(['original','other']), new Set(['a','b']));
test('refresh a reviewed table once without altering precision in a separate table on the same benchmark', () => {
  const latest = structuredClone(source);
  latest.original[0].rows[0].values[0] = 70;
  latest.original[0].retrieved = date;
  const updated = sync(raw, latest);
  assert.match(updated, /0\.0,/);
  assert.deepEqual(JSON.parse(updated), { original:[manual, ...latest.original] });
  assert.equal(sync(updated, latest), updated);
  assert.equal(sync(raw, source), raw);
});
test('refreshing a mixed row must keep its harness on the reviewed measures', () => {
  const tables = structuredClone(source);
  const row = tables.original[0].rows[0];
  row.harnessId = 'one';
  row.harnessMeasures = ['Accuracy'];
  const stored = JSON.stringify(tables, null, 2);
  assert.equal(sync(stored, tables), stored);
  for (const changed of [undefined, ['Error'], ['Accuracy', 'Error']]) {
    row.harnessMeasures = changed;
    assert.throws(() => sync(stored, tables), /changed scope/);
    assert.throws(() => sync(JSON.stringify(tables, null, 2), JSON.parse(stored)), /changed scope/);
  }
});
test('a refresh cannot silently add, replace or drop an explicit table link', () => {
  for (const field of ['harnessId', 'productId'] as const) {
    const linked = structuredClone(source);
    linked.original[0].rows[0][field] = 'one';
    const stored = JSON.stringify(linked, null, 2);
    assert.equal(sync(stored, linked), stored);
    assert.throws(() => sync(raw, linked), /changed scope/);
    assert.throws(() => sync(stored, source), /changed scope/);
    linked.original[0].rows[0][field] = 'two';
    assert.throws(() => sync(stored, linked), /changed scope/);
  }
});
test('review changes to table scope, model, date, fields and previously published cells before replacing rows', () => {
  const t = source.original[0];
  for (const patch of [{key:'new'}, {source:'https://other.org/'}, {retrieved:'2025-12-12'},
    {columns:[...t.columns].reverse()}, ...[{label:'Other'}, {model:'b'}, {setting:'low'}, {values:[50,null]}].map(changes => ({
      rows:[{...t.rows[0],...changes}, {label:'Additional',values:[90,4]}],
    }))]) assert.throws(() => sync(raw,{original:[{...t,...patch}]}));
  assert.throws(() => sync(raw, {}));
  assert.throws(() => sync(raw, {other:[t]}));
});
