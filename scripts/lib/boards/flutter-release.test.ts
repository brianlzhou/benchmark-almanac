import assert from 'node:assert/strict';
import test from 'node:test';
import { flutterSpread } from './flutter-release.ts';

const old = 'flutterbench-baseline-2026-12-08';
const next = 'flutterbench-baseline-2026-12-11';
const title = 'Avg Result Score (%) Mean Result Score across tasks: Outcome (65%) + Quality (35%), shown with ';
const sd = title + 'standard deviation (± SD).';
const ci = title + 'its 95% confidence interval (± 95% CI).';
const before = { scoreSd: 0.0414 };
const after = { ...before, scoreCi95: 0.0137 };

test('Flutter refuses the older SD-only release so a stale response cannot remove the new intervals', () => {
  assert.throws(() => flutterSpread(old, sd, before), /snapshot/);
});

test('Flutter reads the mean result score interval and retains the SD', () => {
  assert.equal(flutterSpread(next, ci, after), 0.0137);
  assert.deepEqual(after, { scoreSd: 0.0414, scoreCi95: 0.0137 });
});

test('Flutter rejects drift, swapped labels and missing or malformed spreads', () => {
  assert.throws(() => flutterSpread(next + '-new', ci, after));
  assert.throws(() => flutterSpread(next, sd, after));
  assert.throws(() => flutterSpread(old, ci, before));
  assert.throws(() => flutterSpread(next, ci, before));
  assert.throws(() => flutterSpread(old, sd, after));
  for (const bad of [NaN, Infinity, -0.1, 1.1]) {
    assert.throws(() => flutterSpread(next, ci, { ...after, scoreCi95: bad }));
    assert.throws(() => flutterSpread(next, ci, { ...after, scoreSd: bad }));
  }
});
