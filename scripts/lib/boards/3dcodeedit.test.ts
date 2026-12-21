import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { harnessForMeasure, type MeasureTables } from '../../../src/lib/measure-tables.ts';
import board from '../../leaderboards/3dcodeedit.ts';
import { codeEditRows } from './3dcodeedit.ts';

// The 17 editors in Table 3 reappear in a different order in Table 12.
function fixture() {
  const td = (xs: string[]) => xs.map(x => '<td>' + x + '</td>').join('');
  const rates = ['0.0', '12.3', '11.1', '8.3', '5.6', '2.0', '6.6', '95.3'];
  const names = Array.from({ length: 17 }, (_, i) => 'Editor ' + i);
  const head = ['', 'Model', 'Geometric', 'G1', 'G2', 'G3', 'G4', 'Open-ended', 'S', 'C', 'All', 'Exec.'];
  const main = names.map((name, i) => {
    const group = i === 0 ? '<td rowspan="9">Proprietary</td>' : i === 9 ? '<td rowspan="8">Open-weight</td>' : '';
    return '<tr>' + group + td([name, '', ...rates.slice(0, 4), '', ...rates.slice(4)]) + '</tr>';
  });
  const extra = ['Qwen3.5-27B', 'Qwen3.5-35B-A3B', 'Qwen3.5-9B', 'Qwen3.5-4B', 'Qwen3.5-2B'];
  const all = [
    '<td></td><td colspan="7">All-pass rate</td><td></td>',
    td(['Model', 'G1', 'G2', 'G3', 'G4', 'S', 'C', 'All', 'Exec.']),
    ...[...names.reverse(), ...extra, 'Average'].map(label => td([label, ...rates])),
  ];
  return '<figure id="A7.T14"><table><tr><td>Timeline</td></tr></table></figure>' +
    '<figure id="S3.T3"><table><tr>' + td(head) + '</tr>' + main.join('') +
    '<tr><td colspan="2">Average</td><td colspan="10"></td></tr></table></figure>' +
    '<figure id="A7.T12"><table>' + all.map((s, i) => '<tr id="A7.T12.2.' + (i + 1) + '">' + s + '</tr>').join('') +
    '</table></figure>';
}

test('3DCodeEdit joins the full-task tables by name, keeping the published All rate and execution separately', () => {
  const rows = codeEditRows(fixture());
  assert.equal(rows.length, 22);
  assert.equal(board.url, 'https://arxiv.org/html/2610.38231v2#A7.T12');
  assert.deepEqual(rows[0], {
    model: 'Editor 16', setting: 'Single shot, medium effort or equivalent', trials: 1,
    open: true, link: board.url + '.2.3', score: 6.6,
    metrics: { G1: 0, G2: 12.3, G3: 11.1, G4: 8.3, S: 5.6, C: 2, exec: 95.3 },
  });
  assert.equal(rows[8].open, false);
  assert.equal(rows[17].open, undefined);
  assert.equal(rows[21].link, board.url + '.2.24');
  assert.deepEqual(Object.keys(board.parts), ['G1', 'G2', 'G3', 'G4', 'S', 'C']);
  assert.equal(board.stats.exec.unit, '%');
});

test('3DCodeEdit rejects repeated editors, incompatible tables, broken links and invalid rates', () => {
  const html = fixture();
  for (const changed of [
    '', html + html, html.replace('G1', 'G2'), html.replace('Average', 'Other'),
    html.replace('Editor 1', 'Editor 0'), html.replace('A7.T12.2.24', 'A7.T12.2.99'),
    html.replace('Qwen3.5-2B', 'Qwen3.5-4B'), html.replace('Qwen3.5-2B', 'Timeline'),
    html.replace(/<tr id="A7\.T12\.2\.24">.*?<\/tr>/, ''), html.replace('rowspan="9"', 'rowspan="8"'),
    html.replace('<td>0.0</td>', ''), html.replace('6.6', '6.7'), html.replaceAll('95.3', '101.0'),
    html.replaceAll('8.3', '—'), html.replaceAll('12.3', '12.3 ± 2.0'), html.replaceAll('5.6', '-5.6'),
    html.replaceAll('95.3', '5.0'), html.replaceAll('6.6', ''),
  ]) assert.throws(() => codeEditRows(changed));
});

test('3DCodeEdit keeps the 312-task timeline, configurations and verifier checks separate from full scores', () => {
  const saved = JSON.parse(readFileSync(new URL('../../../data/measure-tables.json', import.meta.url), 'utf8')) as MeasureTables;
  const tables = Object.fromEntries(saved[board.benchmark].map(t => [t.key, t]));
  assert.equal(tables.timeline.rows.length, 44);
  assert.equal(tables.timeline.rows.find(r => r.label === 'Gemini 2.5 Flash')?.model, 'gemini-2-5-flash-jun-2025');
  assert.equal(tables.timeline.rows.find(r => r.label === 'Claude Opus 5.5')?.values[6], 67.6);
  assert.equal(tables.effort.rows.length, 41);
  assert.equal(tables.failures.rows.length, 76);
  assert.equal(tables.feedback.rows.find(r => r.label === 'gpt-oss-120b')?.values[2], null);
  assert.equal(tables.revisions.rows.find(r => r.label === 'Qwen3-Coder-Next')?.values[1], null);
  assert.equal(harnessForMeasure(tables.codex.rows[0], 'Codex CLI'), 'codex');
  assert.equal(harnessForMeasure(tables.codex.rows[0], 'Best effort'), undefined);
  assert.ok(tables.verifiers.columns.every(c => c.kind === 'stat'));
  assert.ok(tables.overlap.rows.every(r => !r.model));
  assert.deepEqual(tables.overlap.rows.at(-1)?.values, [69.9, 69.1, 82.6, 0.38]);
});
