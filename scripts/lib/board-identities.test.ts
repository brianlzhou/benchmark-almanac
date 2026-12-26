import assert from 'node:assert/strict';
import test from 'node:test';
import { boardDuplicates, checkBoardIdentities, checkRetainedParticipants } from './board-identities.ts';
import { makeResolver } from './models.ts';

const row = (model: string, score: number, setting: string | null = null, harness: string | null = null, board = 'test') =>
  [board, model, setting, harness, score] as const;

test('different raw names can collide only after the catalog resolves them', () => {
  const resolve = makeResolver();
  const rows = ['MiniMax-M4', 'MiniMax M4'].map((name, i) => row(resolve(name)!.id, 1285 + 4 * i));
  const old = { rows: [row('minimax-m4', 1287)] };
  assert.throws(() => checkBoardIdentities(old, { rows }), /minimax-m4, 1 to 2/);
  assert.throws(() => checkBoardIdentities(old, { rows: rows.slice().reverse() }), /minimax-m4, 1 to 2/);
  assert.equal(rows.length, 2);
});

test('a prior collision cannot hide a second collision or a larger group', () => {
  const previous = { rows: [row('existing', 1), row('existing', 2)] };
  const next = { rows: [row('existing', 3), row('existing', 4)] };
  const snapshot = structuredClone(next);
  assert.equal(checkBoardIdentities(previous, next), 1);
  assert.deepEqual(next, snapshot);
  assert.throws(() => checkBoardIdentities(previous, { rows: [...next.rows, row('existing', 3)] }), /2 to 3/);
  assert.throws(() => checkBoardIdentities(previous, { rows: [row('new', 3), row('new', 4)] }), /0 to 2/);
  assert.throws(() => checkBoardIdentities({ rows: [] }, next), /0 to 2/);
});

test('catalog and unlisted entries, boards, settings and harnesses remain distinct', () => {
  const rows = [row('name', 4), row('name', 5, 'high'), row('name', 5, null, 'tool'), row('name', 5, null, null, 'other')];
  const snapshot = { rows, others: [row('name', 4)] };
  assert.deepEqual(boardDuplicates({ rows: [] }, snapshot), []);
  const old = { rows: [row('a', 3, '')] };
  assert.throws(() => checkBoardIdentities(old, { rows: [...old.rows, row('a', 4)] }), /1 to 2/);
});

test('unlisted names stay out of the failure shown on a public board', () => {
  const record = row('Private Display Name', 1);
  const previous = { rows: [], others: [record] };
  const next = { rows: [], others: [record, record] };
  assert.throws(() => checkBoardIdentities(previous, next), (e: Error) =>
    e.message.includes('unlisted entry') && !e.message.includes('Private Display Name'));
});

test('a rematch cannot move two labels onto the same catalog key', () => {
  const previous = { rows: [row('id', 3)], others: [row('name', 2)] };
  assert.throws(() => checkBoardIdentities(previous, { rows: [...previous.rows, row('id', 2)] }), /1 to 2/);
});

test('undated results can grow and change rank without losing a model or configuration', () => {
  const a = row('a', 1, 'high', 'ReAct');
  const b = row('b', 2);
  const c = row('c', 3);
  const prior = { rows: [a, b], others: [c] };
  checkRetainedParticipants(prior, { rows: [b, row('a', 4, 'high', 'ReAct')], others: [row('d', 5), c] });
  for (const changed of [row('a', 1, 'low', 'ReAct'), row('a', 1, 'high', 'other'), row('d', 4)]) {
    assert.throws(() => checkRetainedParticipants(prior, { rows: [b, changed, c], others: [c] }), /lost a participant/);
  }
  assert.throws(() => checkRetainedParticipants(prior, { rows: [a, b, c] }), /lost a participant/);
  assert.throws(() => checkRetainedParticipants({ rows: [a, a] }, { rows: [a, b] }), /lost a participant/);
});
