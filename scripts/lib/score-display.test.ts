import assert from 'node:assert/strict';
import { test } from 'node:test';
import { score, scoreBare, shortNum, detailedPercent, boardDetail, boardScore } from '../../src/lib/format.ts';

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

test('board observations distinguish close percentages without changing compact summaries', () => {
  assert.equal(boardScore(62.201), '62.201%');
  assert.equal(boardScore(62.199), '62.199%');
  assert.equal(boardDetail(94.98, '%'), '94.98%');
  assert.equal(boardScore(5.0001), '5.0001%');
  assert.equal(boardScore(99.999999), '99.999999%');
  assert.equal(boardScore(2 / 3), score(2 / 3));
  assert.equal(boardScore(53.4), '53.4%');
  assert.equal(boardScore(100), '100%');
  assert.equal(boardScore(62.201, 'rating'), '62.201');
  assert.equal(score(62.201), '62.2%');
});

test('prices in any dollar column keep fractional cents and zero', () => {
  for (const unit of ['$', 'usd']) {
    assert.equal(boardDetail(5.625, unit), '$5.625');
    assert.equal(boardScore(7.5, unit), '$7.50');
    assert.equal(boardScore(3851.135, unit), '$3,851.135');
    assert.equal(boardDetail(0, unit), '$0.00');
    assert.equal(boardDetail(0.000013, unit), '$0.000013');
    for (const value of [-1, NaN, Infinity]) assert.equal(boardDetail(value, unit), undefined);
  }
  for (const unit of ['count', 'cny', 'usd-per-mtok', 'tokens']) assert.equal(boardDetail(5.625, unit), undefined);
});

test('short board scores and indices keep their published precision across bars and tables', () => {
  for (const unit of ['score', 'index']) {
    for (const n of [4.305, 4.304, 4.1598, 44.06, -0.023, 0.0001]) {
      assert.equal(boardDetail(n, unit), String(n));
      assert.equal(boardScore(n, unit), String(n));
    }
    for (const n of [4, 4.3, 1 / 3, 4.15982964232515, NaN, Infinity]) {
      assert.equal(boardDetail(n, unit), undefined);
    }
  }
  assert.equal(score(44.06, 'index'), '44.1');
  assert.equal(boardDetail(4.305, 'seconds'), undefined);
});
