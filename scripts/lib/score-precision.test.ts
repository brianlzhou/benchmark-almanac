import assert from 'node:assert/strict';
import { test } from 'node:test';
import { intervalValue, scoreValues } from './score-precision.ts';

test('printed paper scores, other metrics and costs keep the reported digits', () => {
  const row = { model: 'A', score: 0.600141, metrics: { stepScore: 0.596116, time: 135426, missing: NaN }, cost: 0.012345 };
  assert.deepEqual(scoreValues(row, true), { score: 0.600141, metrics: { stepScore: 0.596116, time: 135426 }, cost: 0.012345 });
  assert.equal(scoreValues({ ...row, score: 0.29 * 100 }, true).score, 29);
  assert.equal(scoreValues({ ...row, score: 72.3125 }, true).score, 72.3125);
});

test('live scores retain existing rounding on either side of ten', () => {
  const row = { model: 'A', score: 0.600141, metrics: { stepScore: 0.596116, time: 135426 }, cost: 0.012345 };
  assert.deepEqual(scoreValues(row, false), { score: 0.6001, metrics: { stepScore: 0.59612, time: 135430 }, cost: 0.01235 });
  assert.equal(scoreValues({ ...row, score: -72.3125 }, false).score, -72.31);
  assert.deepEqual(scoreValues({ model: 'A', score: 10 }, false), { score: 10, metrics: {}, cost: null });
});

test('live reports can preserve individual exact metrics without changing estimates or headline rounding', () => {
  const row = {
    model: 'A',
    score: 84.8125,
    cost: 0.012345,
    metrics: { tokens: 463165, publishedRate: 64.44333333, estimatedRate: 64.44333333, absent: NaN },
  };
  assert.deepEqual(scoreValues(row, false, ['tokens', 'publishedRate', 'absent']), {
    score: 84.81,
    metrics: { tokens: 463165, publishedRate: 64.44333333, estimatedRate: 64.443 },
    cost: 0.01235,
  });
});

test('a live board can keep published cents on whole-run costs without changing default rounding', () => {
  const row = { model: 'A', score: 35.031, cost: 380.23, metrics: { value: 0.596116 } };
  assert.equal(scoreValues(row, false).cost, 380.2);
  assert.equal(scoreValues(row, false, ['cost']).cost, 380.2);
  assert.deepEqual(scoreValues({ ...row, preserveCostPrecision: true }, false), { score: 35.03, cost: 380.23, metrics: { value: 0.59612 } });
  assert.equal(scoreValues({ ...row, preserveCostPrecision: true, cost: NaN }, false).cost, null);
});

test('an exact live score preserves distinct published values without changing costs or metrics', () => {
  const a = { model: 'A', score: 16.123, metrics: { other: 32.12863 }, cost: 380.23 };
  const b = { ...a, model: 'B', score: 16.124 };
  assert.equal(scoreValues(a, false).score, scoreValues(b, false).score);
  for (const row of [a, b]) {
    assert.deepEqual(scoreValues({ ...row, preserveScorePrecision: true }, false),
      { score: row.score, metrics: { other: 32.129 }, cost: 380.2 });
  }
});

test('unscaled source numbers preserve both bounds and asymmetric offsets only on request', () => {
  const score = 1407.2601822395143;
  const metrics = { lowerOffset: 13.765981576183322, upperOffset: 13.765981576183094, pricePerSample: 0 };
  const row = { model: 'A', score, metrics, cost: 0.123456789, preserveScorePrecision: true as const };
  assert.deepEqual(scoreValues({ ...row, preserveSourceNumbers: true }, false), { score, metrics, cost: 0.1235 });
  assert.equal(scoreValues(row, false).score, Number(score.toPrecision(15)));
  assert.equal(scoreValues(row, false).metrics.lowerOffset, 13.766);
  assert.equal(scoreValues(row, false, ['lowerOffset']).metrics.lowerOffset, Number(metrics.lowerOffset.toPrecision(15)));
  for (const bound of [score - metrics.lowerOffset, score + metrics.upperOffset]) {
    assert.equal(intervalValue(bound, false, true), bound);
    assert.equal(intervalValue(bound, false), Number(bound.toPrecision(5)));
    assert.equal(intervalValue(bound, true), Number(bound.toPrecision(15)));
  }
  for (const invalid of [null, undefined, NaN, Infinity, '1']) {
    assert.equal(intervalValue(invalid, false, true), undefined);
    assert.equal(intervalValue(invalid, true), undefined);
  }
});

test('unscaled USD needs both source and cost precision, including for very small prices', () => {
  const cost = 0.006337411975483262;
  const row = { model: 'A', score: 0.75, cost };
  assert.notEqual(Number(cost.toPrecision(15)), cost);
  for (const fixed of [true, false]) {
    const exact = { ...row, preserveCostPrecision: true as const, preserveSourceNumbers: true as const };
    assert.equal(scoreValues(exact, fixed).cost, cost);
    assert.equal(scoreValues({ ...row, preserveCostPrecision: true }, fixed).cost, Number(cost.toPrecision(15)));
    assert.equal(scoreValues({ ...row, preserveSourceNumbers: true }, fixed).cost, scoreValues(row, fixed).cost);
    for (const invalid of [0, -1, NaN, Infinity, undefined]) {
      assert.equal(scoreValues({ ...exact, cost: invalid }, fixed).cost, null);
    }
  }
});
