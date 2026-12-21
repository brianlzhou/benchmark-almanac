import assert from 'node:assert/strict';
import test from 'node:test';
import { boardRanks, sharedLead } from '../../src/lib/board-ranking.ts';

const board = (...scores: number[]) => scores.map(value => ({ value }));

test('count the winners in each displayed view, including unlisted systems', () => {
  const rows = board(100, 100, 98, 98, 96);
  assert.equal(sharedLead(rows, '%', 'entries'), '2 entries share the top score of 100%');
  assert.deepEqual(boardRanks(rows), [1, 1, 3, 3, 5]);
  assert.equal(sharedLead(rows.slice(1), '%', 'models'), undefined);
  assert.equal(sharedLead([], '%', 'entries'), undefined);
  assert.equal(sharedLead(rows.slice(0, 1), '%', 'entries'), undefined);
});

test('respect a lower-is-better order and tied zero scores without comparing display strings', () => {
  const rows = board(0, 0, 0, 0.002, 0.003);
  assert.equal(sharedLead(rows, '%', 'products'), '3 products share the top score of 0%');
  assert.deepEqual(boardRanks(rows), [1, 1, 1, 4, 5]);
  const close = board(1 / 3, 1 / 3 + Number.EPSILON, 0.8, 0.8);
  assert.equal(sharedLead(close, '%', 'models'), undefined);
  assert.deepEqual(boardRanks(close), [1, 2, 3, 3]);
});
