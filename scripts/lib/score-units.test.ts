import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isHeadlineScore, isPercent, normUnit } from '../../src/lib/score-units.ts';

test('numeric headline scores keep their reported units', () => {
  for (const name of ['brier', 'speedup', 'rating', 'minutes', 'index', 'usd', 'elo', 'score']) {
    assert.equal(normUnit(' ' + name.toUpperCase() + ' '), name);
    assert.ok(isHeadlineScore(0, name, undefined, name));
  }
  assert.ok(isHeadlineScore(1.98, 'x speedup', undefined, 'speedup'));
  assert.ok(!isHeadlineScore(0.1617, 'brier', undefined, 'score'));
  assert.ok(!isHeadlineScore(57.8, 'index', undefined, '%'));
  assert.equal(normUnit('$'), 'usd');
  assert.equal(normUnit('score/10'), 'score');
});

test('the site and the database omit empty mentions and secondary measures from headline rankings', () => {
  for (const missing of [null, undefined, '', '57', NaN, Infinity, -Infinity]) {
    assert.ok(!isHeadlineScore(missing, '%', undefined, '%'));
  }
  assert.ok(!isHeadlineScore(91, '%', 'partial', '%'));
  assert.ok(!isHeadlineScore(5, 'score', 'score', 'score'));
  assert.ok(isHeadlineScore(0, null, undefined));
  for (const unit of ['F1', '%', 'ANLS %', 'ANLS x100', '% win', 'pass@1', 'accuracy', 'percent']) {
    assert.ok(isPercent(unit));
    assert.ok(isHeadlineScore(100, unit, undefined));
    assert.ok(!isHeadlineScore(100.01, unit, undefined));
    assert.ok(!isHeadlineScore(-0.1, unit, undefined));
  }
});
