import assert from 'node:assert/strict';
import { test } from 'node:test';
import { score, scoreBare, shortNum, detailedPercent } from '../../src/lib/format.ts';

test('small rates and near-perfect percentages stay distinct from zero and 100', () => {
  for (const n of [0.003, 0.00001, 99.95, 99.999, 99.9999]) {
    assert.equal(score(n), String(n) + '%');
    assert.equal(scoreBare(n), String(n));
    assert.equal(shortNum(n), String(n));
  }
  assert.equal(score(0), '0%');
  assert.equal(score(100), '100%');
  assert.equal(score(67.54), '67.5%');
  assert.equal(score(3.985), '3.98%');
});

test('fractional ratings stay distinct while Elo keeps its whole points', () => {
  assert.deepEqual([3.09, 2.81, 2.79, 2.53].map(v => score(v, 'rating')), ['3.09', '2.81', '2.79', '2.53']);
  assert.equal(score(2.81 - 2.79, 'rating'), '0.02');
  assert.equal(scoreBare(1200, 'rating'), '1,200');
  assert.equal(scoreBare(1345.6, 'elo'), '1,346');
});

test('small signed percentages and near-perfect scores stay distinct on charts and boards', () => {
  for (const v of [-0.0494, 0.001320132, 0.005, 0.006, 0.014, 0.0251, 0.0324, 0.056, 0.063, 99.91, 99.939, 99.949]) {
    assert.equal(detailedPercent(v), String(v));
    assert.equal(score(v), String(v) + '%');
    assert.equal(scoreBare(v), String(v));
  }
  for (const v of [99.91, 99.939, 99.949]) assert.equal(shortNum(v), String(v));
  for (const v of [0, 0.1, 2.79, 3.985, 99.9, 100]) assert.equal(detailedPercent(v), undefined);
  assert.equal(score(0.0181159420289855), '0.0181159420289855%');
  assert.equal(score(0.0999999999), '0.0999999999%');
  assert.equal(score(99.9999999999), '99.9999999999%');
});
