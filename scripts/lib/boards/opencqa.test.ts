import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openCqaRows } from '../../leaderboards/opencqa.ts';
const names = ['BERTQA', 'ELECTRA', 'BART', 'T5', 'VLT5', 'GPT2', 'CODR'];
const setups = ['With Article Provided', 'With Summary Provided', 'Without Summary Provided'];
const values = (i: number) => '44.21/32.40/' + (30 + i) + '.55 40.30% -0.321 2.101 82.03 12.50';
const table = (boxes: boolean) =>
  setups.flatMap((s, i) => {
    const list = names.slice(i === 2 ? 2 : 0);
    const row = (n: string) => ' ' + n + ' Generative ' + values(i);
    return [
      ' Setup ' + (i + 1) + ':' + (boxes ? '' : ' ') + s,
      ...(boxes ? list.map((n) => row('Bboxes-' + n)) : []),
      ...list.map(row),
    ];
  });
const types = (setting: string) => [
  ' VLT5 (' + setting + ')',
  ' Bar Line Pie Area Scatter',
  ' ROUGE " ' + '44.0/22.0/33.7 '.repeat(5),
  ' BLEURT " -0.129 0.100 -0.090 0.080 0.060',
  ' CIDEr " 2.1 3.2 0.0 5.2 6.1',
  ' BERTScore " 90.1 65.9 75.9 98.5 90.2',
];
const pdf = [
  'ROUGE_-F (1/2/L)',
  ...table(false),
  'Table 2: Evaluation results for different models on the test set.',
  ...['T5', 'VLT5'].flatMap((n) => ['Question', 'Summary'].map((k) => ' ' + n + '-Only ' + k + ' ' + values(5))),
  ...table(true),
  'Table 5: Ablation study results',
  ...setups.flatMap(() => ['Bboxes-VLT5', 'VLT5', 'Bboxes-T5', 'T5'].map((k) => ' ' + k + ' 44.4% 30.2% 41.7%')),
  'Table 6: Chart Extraction Factor',
  ...types('Without Summary'),
  ...types('With Summary'),
].join('\n');
test('OpenCQA reads all settings and preserves negative BLEURT', () => {
  for (const p of [pdf, pdf.replace(/[!-~]/g, (x) => String.fromCharCode(0xf120 - x.charCodeAt(0)))]) {
    const rows = openCqaRows(p);
    assert.equal(rows.length, 19);
    assert.equal(rows[0].score, 30.55);
    assert.equal(rows[11].metrics?.bleurtBar, -0.129);
    assert.equal(rows[11].metrics?.boxesbleurt, -0.321);
    assert.equal(rows[11].metrics?.onlySummaryrougeL, 35.55);
    assert.equal(rows[11].metrics?.cefRecall, 30.2);
    assert.equal(rows[16].metrics?.Bar, 33.7);
    assert.equal(rows[16].setting, 'No summary');
  }
});
test('OpenCQA rejects a missing comparison and conflicting cross-table measures', () => {
  for (const k of ['30.55', 'Bboxes-T5', 'BERTQA', 'Bar Line', 'VLT5-Only', '44.4%'])
    assert.throws(() => openCqaRows(pdf.replace(k, '')));
  assert.throws(() => openCqaRows(pdf.replace('30.55', '31.55')));
});
