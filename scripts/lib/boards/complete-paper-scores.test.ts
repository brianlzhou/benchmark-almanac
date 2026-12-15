import { test } from 'node:test';
import assert from 'node:assert/strict';
import { completePaperScores } from './complete-paper-scores.ts';

const inputs = [{ model: 'A', setting: 'Standard', metrics: { a: 0, b: 1, c: 1, diagnostic: 99 } }];
const mean = { kind: 'mean', keys: ['a', 'b', 'c'] } as const;
const rate = { kind: 'rate' as const, keys: ['a', 'b', 'c'], denominator: 8 };

test('the named parts determine a mean and the missing parts never change its denominator', () => {
  const formula = { kind: mean.kind, keys: [...mean.keys] };
  const got = completePaperScores(inputs, formula);
  assert.equal(got[0].score, 2 / 3);
  assert.equal(got[0].setting, 'Standard');
  assert.deepEqual(got[0].metrics, inputs[0].metrics);
  assert.notEqual(got[0].metrics, inputs[0].metrics);
  for (const keys of [[], ['a'], ['a', 'a'], ['a', 'b', 'missing']])
    assert.throws(() => completePaperScores(inputs, { kind: 'mean', keys }));
  assert.throws(() => completePaperScores([], formula));
  for (const a of [NaN, Infinity])
    assert.throws(() => completePaperScores([{ model: 'A', metrics: { a, b: 1, c: 2 } }], formula));
});

test('pooled rates use actual counts and the complete denominator', () => {
  assert.equal(completePaperScores(inputs, rate)[0].score, 25);
  assert.equal(completePaperScores(inputs, { ...rate, keys: ['a'] })[0].score, 0);
  for (const denominator of [0, 1, 3.1, -3, Infinity])
    assert.throws(() => completePaperScores(inputs, { ...rate, denominator }));
  for (const c of [-1, 0.5, 8])
    assert.throws(() => completePaperScores([{ model: 'A', metrics: { a: 0, b: 1, c } }], rate));
});

test('weighted geometric means validate every input and all weights', () => {
  const g = { kind: 'weightedGeometricMean' as const, keys: ['a', 'b'], weights: [0.5, 0.5] };
  assert.equal(completePaperScores(inputs, g)[0].score, 0);
  assert.equal(completePaperScores([{ model: 'A', metrics: { a: 4, b: 9 } }], g)[0].score, 6);
  for (const weights of [[1], [0, 1], [0.7, 0.5], [0.7, NaN]])
    assert.throws(() => completePaperScores(inputs, { ...g, weights }));
  assert.throws(() => completePaperScores([{ model: 'A', metrics: { a: -1, b: 1 } }], g));
});
