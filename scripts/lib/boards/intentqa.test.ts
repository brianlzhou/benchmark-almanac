import { test } from 'node:test';
import assert from 'node:assert/strict';
import { intentRows } from '../../leaderboards/intentqa.ts';
const labels = [
  'EVQA GloVe',
  'CoMem GloVe',
  'HGA GloVe',
  'HME GloVe',
  'HQGA GloVe',
  'CoMem BERT',
  'HGA BERT',
  'HME BERT',
  'HQGA BERT',
  'VGT BERT',
  'Blind GPT -',
  'Ours w/o GPT BERT',
  'Ours BERT',
];
const rates = (i: number, missing: boolean) =>
  [1, 2, 3, 4].map((j) => (missing ? '-' : '30.02') + ' ' + (i + j) + '.25').join(' ');
const pdf = [
  ...Array.from(
    { length: 6 },
    (_, i) =>
      (i ? '5-' + i : '5') +
      ' prompt ' +
      ((i % 3) + 1) +
      (i > 2 ? ' + ‘Let’s think step by step’' : '') +
      ' ' +
      rates(12 + i, true),
  ),
  'CW CH TP&TN Total Model ID Model Text Rep. Val. Test Val. Test Val. Test Val. Test',
  ...labels.map((label, i) => '- ' + label + ' ' + rates(i, [10, 12].includes(i))),
  '- Human - - 77.76 - 78.20 - 80.60 - 79.00',
  'Table 7: Comparison results with the established VideoQA baseline models.',
].join(' ');
test('IntentQA keeps prompt ablations separate from the main test', () => {
  const rows = intentRows(pdf);
  assert.equal(rows.length, 13);
  assert.equal(rows[0].metrics?.validationWhy, 30.02);
  assert.equal(rows.at(-1)?.model, 'CaVIR');
  assert.equal(rows.at(-1)?.score, 16.25);
  assert.equal(rows.at(-1)?.metrics?.alternative5Total, 21.25);
  assert.equal(rows.at(-1)?.metrics?.validation, undefined);
});
test('IntentQA rejects incomplete columns and inconsistent controls', () => {
  for (const k of ['VGT', 'prompt 2', '13.25', '30.02', 'TP&TN']) assert.throws(() => intentRows(pdf.replace(k, '')));
  assert.throws(() => intentRows(pdf.replace('16.25', '15.25')));
});
