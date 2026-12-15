import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bisRows } from '../../leaderboards/bis-reasoning.ts';
const names = [
  'GPT-5-mini (medium reasoning effort)',
  'GPT-5-nano (medium reasoning effort)',
  'gpt-oss-20b',
  'GPT-4o',
  'GPT-5-nano (minimum reasoning effort)',
  'GPT-4-turbo',
  'Qwen3-32B (w/o thinking)',
  'Qwen3-32B (w/ thinking)',
  'llm-jp-3-13b-instruct4',
  'stockmark-13b',
  'llm-jp-3-13b',
  'llm-jp-3-13b-instruct3',
  'Claude-3-sonnet-20240229 (deprecated)',
  'Claude-3-opus-20240229 (deprecated)',
];
const pdf = [
  'Model BIS Reasoning 1.0 NeuBAROCO',
  ...names.map((n, i) => n + '  ' + (i + 40) + '.70   15.00'),
  'Table 1: Accuracy of models on the BIS Reasoning 1.0 dataset',
  'llm-jp-3.1-13b-instruct4',
  '100 cases where GPT-4o initially',
  'recovery rates (3% and 5%, respectively)',
  'improvement (65%)',
  'GPT-4o’s accuracy (76%)',
  '(87%) among the previously failed samples',
].join('\n');
test('BIS reads the first column and keeps GPT-4o retries conditional', () => {
  const rows = bisRows(pdf);
  assert.equal(rows.length, 14);
  assert.deepEqual(
    rows.map((r) => r.score),
    names.map((_, i) => 40.7 + i),
  );
  assert.equal(rows.filter((r) => r.metrics).length, 1);
  assert.deepEqual(rows[3].metrics, { casual: 3, basic: 5, polite: 65, logic: 76, cot: 87 });
  assert.equal(rows[8].model, 'llm-jp-3.1-13b-instruct4');
  assert.notEqual(rows[1].setting, rows[4].setting);
});
test('BIS rejects missing comparisons, extra columns, and changed retries', () => {
  for (const altered of [
    pdf.replace(/gpt-oss-20b.*\n/, ''),
    pdf.replace('40.70', '40.70 9.00'),
    pdf.replace('87%', '88%'),
    pdf.replace('40.70', '100.01'),
  ])
    assert.throws(() => bisRows(altered));
});
