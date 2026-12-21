import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esgeniusRows } from '../../leaderboards/esgenius.ts';

// Synthetic scores exercise both sections and the varying number of leading cells.
const headings = 'Type|Family|Model|Size|S.G.|I-T|Rea|Zero-Shot|RAG|Improvement';
const field = (text: string) => '<td>' + text + '</td>';
const api = ['DeepSeek-R1', 'DeepSeek-V3', 'Qwen2.5-Max (qwen-max-2025-01-25)', 'GPT-4o-mini', 'GPT-4o', 'o4-mini', 'o3'];
const rows = Array.from({ length: 50 }, (_, i) => {
  const id = 'A3.T2.2.1.' + (i + 2);
  const group = i === 0 ? '<td rowspan="43">Open Source</td><td>Google Gemma</td>'
    : i === 43 ? '<td rowspan="7">Proprietary API</td><td>DeepSeek</td>'
    : i === 2 ? '<td>Alibaba Qwen</td>' : '';
  const name = i < 2 ? 'Gemma-3' : i < 4 ? 'Qwen2.5' : i === 4 ? 'Qwen2.5-1M' : i < 43 ? 'Qwen3' : api[i - 43];
  const size = i < 2 ? '12B' : i < 5 ? '7B' : i < 43 ? i + 'B' : i < 45 ? '671B' : '8B†';
  const pair = i === 0 ? ['0.2313', '-7.48%'] : i < 43 ? ['0.7501', '200.03%'] : ['-', '-'];
  const values = [name, size, 'L', [1, 3, 4].includes(i) ? 'Yes' : 'No', 'No', '0.2500', ...pair];
  const cells = (group + values.map(field).join('')).replace('<td', '<td id="' + id + '.1"');
  return '<tr id="' + id + '">' + cells + '</tr>';
});
const fixture = '<figure id="A3.T2"><table><tr>' + headings.split('|').map(field).join('') + '</tr>' + rows.join('') + '</table></figure>';

test('ESGenius ranks zero-shot answers and keeps the published signed RAG comparisons', () => {
  const all = esgeniusRows(fixture);
  assert.equal(all.length, 50);
  assert.ok(all.every(r => r.score === 25 && r.setting === 'Zero-shot'));
  assert.equal(all.filter(r => r.metrics && r.open).length, 43);
  assert.deepEqual(all[0].metrics, { rag: 23.13, improvement: -7.48 });
  assert.deepEqual(all[1].metrics, { rag: 75.01, improvement: 200.03 });
  assert.deepEqual(all.slice(0, 5).map(r => r.model), [
    'Gemma-3-12B-pt', 'Gemma-3-12B-it', 'Qwen2.5-7B (base)', 'Qwen2.5-7B-Instruct', 'Qwen2.5-7B-Instruct-1M',
  ]);
  assert.ok(all.slice(43).every(r => !r.metrics && r.open === undefined));
  assert.equal(all[43].model, 'DeepSeek-R1 (snapshot unspecified)');
  assert.equal(all[43].params, 671);
  assert.equal(all[47].model, 'GPT-4o (snapshot unspecified)');
  assert.equal(all[47].params, undefined);
  assert.equal(all[49].link, 'https://arxiv.org/html/2506.01646v2#A3.T2.2.1.51');
});

test('ESGenius rejects group, identity, coverage and unit changes', () => {
  for (const [from, to] of [
    ['Zero-Shot', 'RAG'], ['rowspan="43"', 'rowspan="42"'], ['A3.T2.2.1.5.1', 'bad'],
    [rows[29], ''], ['>Yes<', '>No<'], ['>0.2500<', '>25%<'], ['>0.7501<', '>-<'],
    ['200.03%', '200.03'], ['>-<', '>0.0000<'], ['</figure>', '</figure>' + fixture],
  ]) {
    assert.ok(fixture.includes(from));
    assert.throws(() => esgeniusRows(fixture.replace(from, to)));
  }
});
