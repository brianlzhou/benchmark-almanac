import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mimeRows } from '../../leaderboards/mimeqa.ts';
const names = ['Qwen2.5-VL', 'LLaVA-Video', 'InternVL2.5', 'VideoLLaMA3', 'GPT-4o', 'Gemini-1.5-Pro', 'Gemini-2.5-Pro'];
const values = (k: number, n: number) => Array.from({ length: n }, (_, i) => k + i + '.1').join(' ');
const pdf = [
  'VL L '.repeat(8),
  ...names.map((k, i) => k + ' [2] ' + values(10 + i, 16)),
  'Human 86.0',
  'Model With Text Without Text',
  ...names.map((k, i) => k + ' [2] ' + values(30 + i, 2)),
  'without text in Table 4.',
  'Qwen2.5-VL (with title)',
  values(41, 8),
  'Qwen2.5-VL (without title)',
  'Model Without CoT With CoT',
  ...names.slice(0, 5).map((k, i) => k + ' ' + (10 + i) + '.1% 32.2%'),
  'Table 7: Performance correlation',
  'Table 8: GPT-o3 accuracy',
  'GPT-o3',
  values(65, 8),
  'Human 86.0',
].join(' ');
test('MimeQA aligns vision and text-only columns and appends o3', () => {
  const rows = mimeRows(pdf);
  assert.equal(rows.length, 8);
  assert.equal(rows[0].score, 10.1);
  assert.equal(rows[0].metrics?.textOnly_grounding, 13.1);
  assert.equal(rows[0].metrics?.withTitle_memory, 48.1);
  assert.equal(rows[3].metrics?.withText, 33.1);
  assert.equal(rows[4].model, 'GPT-4o (snapshot unspecified)');
  assert.equal(rows[4].metrics?.chainOfThought, 32.2);
  assert.equal(rows.at(-1)?.metrics?.memory, 72.1);
});
test('MimeQA rejects an absent model, shifted columns or an inconsistent prompt baseline', () => {
  for (const k of ['11.1', 'Gemini-1.5-Pro', '41.1', '10.1%', '68.1'])
    assert.throws(() => mimeRows(pdf.replace(k, '')));
  assert.throws(() => mimeRows(pdf.replace('10.1%', '20.1%')));
});
