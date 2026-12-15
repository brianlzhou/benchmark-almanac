import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreValues } from './score-precision.ts';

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
