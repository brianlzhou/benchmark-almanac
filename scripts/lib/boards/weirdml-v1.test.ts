import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { weirdV1Results, weirdV1Table } from '../../leaderboards/weirdml-v1.ts';
import { makeResolver } from '../models.ts';

const example = ['test (high)', '20.00%', '40.00%', '15.00%', '90.00%', '10.00%', '35.00%', '35.00%'];

test('WeirdML v1 reads the published average and separates reasoning effort', () => {
  const row = weirdV1Table([example], false).complete.get(example[0]);
  assert.deepEqual(row, { model: 'test', setting: 'high', score: 35, metrics: {
    shapes_easy: 20, shapes_hard: 40, shuffle_easy: 15, shuffle_hard: 90, digits_unsup: 10, chess_winners: 35,
  } });
});

test('WeirdML v1 keeps incomplete original rows unranked and preserves printed zeroes', () => {
  const row = ['partial', '0.00%', '30.00%', '-', '-', '-', '-', '15.00%'];
  const result = weirdV1Table([row], true);
  assert.equal(result.complete.size, 0);
  assert.deepEqual(result.partial, [{ label: 'partial', values: [0, 30, null, null, null, null, 15] }]);
  assert.throws(() => weirdV1Table([row], false));
});

test('WeirdML v1 requires the archived scope and complete, consistent percentages', () => {
  assert.throws(() => weirdV1Results('<h1>WeirdML v2</h1>', '2026-12-17'));
  assert.throws(() => weirdV1Table([example, example], false));
  for (const cell of ['20', '101.00%', '-', '21.00%', '20.00%*']) {
    assert.throws(() => weirdV1Table([[example[0], cell, ...example.slice(2)]], false));
  }
  assert.throws(() => weirdV1Table([example.slice(0, -1)], true));
});

test('WeirdML v1 distinguishes older models from their later updates', () => {
  const resolve = makeResolver(board.aliases);
  assert.equal(resolve('deepseek-R1')?.id, 'deepseek-r1');
  assert.equal(resolve('deepseek-r1-0528')?.id, 'deepseek-r1-may-2025');
  assert.equal(resolve('gemini-2.5-flash-preview')?.id, 'gemini-2-5-flash-apr-2025');
  assert.equal(resolve('gemini-2.5-pro-exp-03-25')?.id, 'gemini-2-5-pro-mar-2025');
});
