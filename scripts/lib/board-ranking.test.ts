import assert from 'node:assert/strict';
import test from 'node:test';
import { bestPublishedEntries, boardRanks, publishedKey, sharedLead } from '../../src/lib/board-ranking.ts';

const board = (...scores: number[]) => scores.map(value => ({ value }));

test('only an official PhAIL view shows its published rank ranges, even after filtering', () => {
  const rows = [84, 82, 63].map((value, i) => ({ benchmark: 'phail-droid-everyday', source: 'leaderboard',
    value, metrics: i === 2 ? { rankLow: 3, rankHigh: 3 } : { rankLow: 1, rankHigh: 2 } }));
  assert.deepEqual(boardRanks(rows), ['1–2', '1–2', 3]);
  assert.deepEqual(boardRanks(rows.slice(1)), ['1–2', 3]);
  assert.deepEqual(boardRanks(rows.map(r => ({ ...r, benchmark: 'robolab' }))), [1, 2, 3]);
  assert.deepEqual(boardRanks([...rows, { ...rows[2], source: 'card', value: 60 }]), [1, 2, 3, 4]);
});

test('published entries keep the best complete run per label, including unlisted systems and tied runs', () => {
  const rows = [
    { name: 'A', value: 3, cost: 1 },
    { name: 'A', value: 6, cost: 7 },
    { name: 'Agent + A', value: 6, cost: 2 },
    { name: 'Unlisted', value: 0, cost: 0 },
    { name: 'A', value: 6, cost: 5 },
  ];
  const label = (x: typeof rows[number]) => x.name;
  const higher = bestPublishedEntries(rows, label, 'higher');
  assert.deepEqual([...higher.values()], [rows[1], rows[2], rows[3]]);
  assert.deepEqual(boardRanks([...higher.values()]), [1, 1, 3]);
  assert.equal(bestPublishedEntries(rows, label, 'lower').get(publishedKey({}, 'A')), rows[0]);
  assert.equal(bestPublishedEntries([], label, 'lower').size, 0);
});

test('versions with identical labels and hosted products remain distinct in the measures view', () => {
  const rows = [
    { model: 'may', value: 4 }, { model: 'aug', value: 3 }, { model: 'may', value: 6 },
    { model: 'may', product: 'editor', value: 8 },
    { model: '', product: 'editor', value: 7 }, { model: '', value: 9 },
  ];
  const best = bestPublishedEntries(rows, r => r.model ? 'GPT-4o' : 'Undisclosed', 'higher');
  assert.deepEqual([...best.values()], [rows[2], rows[1], rows[3], rows[4], rows[5]]);
});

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
