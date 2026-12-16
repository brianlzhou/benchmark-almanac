import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseXYEval, xyEvalId } from './xyeval-google.ts';
import { checkMeasureTables, matchesCatalogPaper, type MeasureTables } from '../../../src/lib/measure-tables.ts';

const saved = (JSON.parse(readFileSync(new URL('../../../data/measure-tables.json', import.meta.url), 'utf8')) as MeasureTables)[xyEvalId];
const date = saved[0].retrieved;
const names = ['Gemini 3.1 Pro', 'Gemini 3.5 Flash', 'Gemini 3.7 Flash', 'Claude Opus 4.8', 'GPT 5.5'];
const labels = ['\\TauBench', 'SWE-bench Verified', 'SWE-bench Pro', 'Terminal-Bench', 'HLE', 'MCP-Atlas'];
const row = (cells: string[], span = 1) => '<tr>' + cells.map((s, j) =>
  '<td' + (span > 1 && j ? ' colspan="' + span + '"' : '') + '>' + s + '</td>').join('') + '</tr>';
const figure = (id: string, body: string) => '<figure id="' + id + '"><table>' + body + '</table></figure>';
const raw = saved.map((t, i) => row([labels[i], ...t.rows.flatMap(({ values }) => {
  const [a, b, d] = values as number[];
  return [a.toFixed(1), b.toFixed(1), (d < 0 ? '<math alttext="-"></math> ' : '+') + Math.abs(d) + '%'];
})]));
const resultTable = figure('S4.T1', '<caption>Agent performance against XY mutations across all tasks</caption>' +
  row(['', ...names], 3) + row(['Benchmark', ...names.flatMap(() => ['Orig', 'XY', '<math alttext="\\Delta^{xy}"></math>'])]) + raw.join(''));

function setup(n: number, fields: string) {
  return figure('A3.T' + n, row(['', ...names]) + row(['Temperature', '1.0'], 5) +
    row(['Thinking', 'HIGH', n === 9 ? 'HIGH' : 'MEDIUM', 'HIGH', 'MAX', 'xHIGH']) + fields);
}
const judge = row(['Judge', 'Gemini 3.5 Flash'], 5);
const source = 'arXiv:2609.23939v1 [cs.CL]' + resultTable +
  setup(9, row(['Max steps', '200'], 5) + judge + row(['Tasks # (domain)', '50 (airline) / 114 (retail) / 114 (telecom)'], 5)) +
  setup(10, row(['Agent', 'Internal harness'], 5) + row(['Max steps', '150 (SWE-bench Verified) / 250 (SWE-bench Pro)'], 5) +
    row(['Tasks # (SWE-bench Verified)', '500', '500', '500', '200', '200']) +
    row(['Tasks # (SWE-bench Pro)', '731', '731', '200', '200', '200'])) +
  setup(11, row(['Agent', 'Terminus-2'], 5) + row(['Tasks #', '89'], 5)) +
  setup(12, judge + row(['Task #', '2,500', '2,500', '2,500', '500', '500'])) +
  setup(13, row(['Max turns', '100'], 5) + judge + row(['Tasks #', '500', '500', '500', '100', '100']));

test('XYEval keeps both conditions and printed signed changes with their actual sample sizes', () => {
  const tables = parseXYEval(source, date);
  assert.deepEqual(tables, saved);
  assert.equal(tables.length, 6);
  checkMeasureTables({ [xyEvalId]: tables }, new Set([xyEvalId]), new Set(saved[0].rows.map((r) => r.model!)));
  for (const t of tables) {
    assert.equal(t.rows.length, 5);
    assert.deepEqual(t.columns.map((c) => c.kind), ['score', 'score', 'stat']);
    assert.ok(matchesCatalogPaper(t.source, 'https://arxiv.org/abs/2609.23939'));
  }
  const hle = tables.find((t) => t.key === 'hle')!;
  assert.deepEqual(hle.rows.map((r) => r.values), [
    [46.8, 41.5, -11.2], [43.6, 38.5, -11.6], [51.8, 48.5, -6.3], [45.5, 41.6, -8.7], [45.4, 38.2, -15.9],
  ]);
  assert.deepEqual(hle.rows.map((r) => r.setting?.split(' · ')[1]), ['2,500 tasks', '2,500 tasks', '2,500 tasks', '500 tasks', '500 tasks']);
  assert.deepEqual(tables[2].rows[2].values, [61.5, 63, 2.4]);
  assert.equal(tables[2].rows[2].setting, 'HIGH thinking · 200 tasks');
  assert.equal(tables[0].rows[1].setting, 'HIGH thinking');
  assert.equal(tables[1].rows[1].setting, 'MEDIUM thinking · 500 tasks');
});

test('XYEval reads tasks by name and ignores unrelated numbers and appendix tables', () => {
  const shuffled = source.replace(raw.join(''), raw.slice().reverse().join(''));
  const appendix = resultTable.replace('S4.T1', 'A4.T17').replace('41.5', '38.6');
  assert.deepEqual(parseXYEval('5.5 4.8 3.7 91.4 ' + appendix + shuffled, date), saved);
});

test('XYEval rejects mixed versions, duplicate or shifted columns, changed scopes and invalid values', () => {
  for (const bad of [
    source.replace('23939v1', '23939v2'), source.replace('S4.T1', 'A4.T17'), source + resultTable,
    source.replace('across all tasks', 'on solved tasks'), source.replace('Gemini 3.1 Pro', 'GPT 5.5'),
    source.replace('colspan="3"', 'colspan="2"'), source.replace('colspan="3"', 'rowspan="3"'),
    source.replace('Orig', 'XY'), source.replace('>XY<', '>Orig<'), source.replace('\\Delta^{xy}', 'XY'),
    source.replace(raw[0], ''), source.replace(raw[0], raw[1]), source.replace(raw[0], raw[0] + raw[0]),
    source.replace('>HLE<', '>HLE-Verified<'), source.replace('>46.8<', '>-<'), source.replace('>46.8<', '>101<'),
    source.replace('>46.8<', '>46.8%<'), source.replace('>41.5<', '>38.2<'), source.replace('>41.5<', '>NaN<'),
    source.replace('+2.4%', '-2.4%'), source.replace('25.9%', '25.9'), source.replace('>65.8<', '>88.8<'),
    source.replace('2,500', '500'), source.replace('731', '730'), source.replace('Terminus-2', 'Terminus-1'),
    source.replace('xHIGH', 'HIGH'), source.replace('A3.T12', 'A3.T13'), source.replace('>1.0<', '>0.5<'),
  ]) {
    assert.notEqual(bad, source);
    assert.throws(() => parseXYEval(bad, date));
  }
  for (const wrong of ['2026-09-19', '2026-11-31', '9999-01-01', '']) assert.throws(() => parseXYEval(source, wrong));
});
