import assert from 'node:assert/strict';
import test from 'node:test';
import { tinyasrCell } from '../../leaderboards/tinyasr.ts';

function cell(metric = 'WER', first = '143.40', second = '136.54') {
  return {
    text: first, html: first,
    attrs: {
      'data-m': 'model', 'data-wer': first, 'data-cer': second,
      title: 'Language · Set · model: ' + first + '% ' + metric + ' / ' + second + '% CER (n=398/399)',
    },
  };
}

test('tinyasr keeps errors above 100% and the cell counts even when the header lists more clips', () => {
  assert.deepEqual(tinyasrCell(cell(), 'model', 'Set', 400),
    { language: 'Language', primary: 'WER', wer: 143.4, cer: 136.54, used: 398, total: 399 });
});

test('tinyasr does not create a word error rate for character-only sets', () => {
  const c = tinyasrCell(cell('CER', '4.21', '4.21'), 'model', 'Set', 400);
  assert.equal(c.wer, undefined);
  assert.equal(c.cer, 4.21);
  assert.throws(() => tinyasrCell(cell('CER'), 'model', 'Set', 400), /Invalid tinyasr/);
});

test('tinyasr rejects a changed model, set, percent value or clip count', () => {
  assert.throws(() => tinyasrCell(cell(), 'other', 'Set', 400), /tinyasr/);
  assert.throws(() => tinyasrCell(cell(), 'model', 'Other', 400), /tinyasr/);
  assert.throws(() => tinyasrCell(cell(), 'model', 'Set', 397), /tinyasr/);
  const c = cell();
  c.attrs['data-cer'] = '10.2';
  assert.throws(() => tinyasrCell(c, 'model', 'Set', 400), /tinyasr/);
});
