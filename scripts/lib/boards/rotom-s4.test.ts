import assert from 'node:assert/strict';
import test from 'node:test';
import { s4Record } from './rotom-s4.ts';

function fixture() {
  return [
    ['', 'A', 'B', 'Control'],
    ['A', '', '1–2', '2–0'],
    ['B', '2–1', '', '·'],
    ['Control', '0–2', '·', ''],
  ].map(row => row.map(text => ({ text })));
}

test('Gen9 s4 counts each opponent once, including the unranked control', () => {
  const table = fixture();
  assert.deepEqual(s4Record(table, 1, '5'), { wins: 3, losses: 2, trials: 5 });
  assert.deepEqual(s4Record(table, 2, '3'), { wins: 2, losses: 1, trials: 3 });
});

test('Gen9 s4 rejects mixed ladders, asymmetry, missing records and a filled diagonal', () => {
  assert.throws(() => s4Record(fixture(), 1, '29/18'), /game count/);
  assert.throws(() => s4Record(fixture(), 1, '47'), /game count/);
  const table = fixture();
  table[2][1].text = '1–2';
  assert.throws(() => s4Record(table, 1, '5'), /head-to-head/);
  table[2][1].text = '·';
  assert.throws(() => s4Record(table, 2, '3'), /empty pairing/);
  table[1][1].text = '0–0';
  assert.throws(() => s4Record(table, 1, '5'), /empty pairing/);
});
