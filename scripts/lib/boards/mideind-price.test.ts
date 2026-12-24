import assert from 'node:assert/strict';
import test from 'node:test';
import board, { mideindPrice } from '../../leaderboards/icelandic-llm-leaderboard-v2.ts';
import { scoreValues, validPriceDate } from '../score-precision.ts';

const price = { input: 0.125402, output: 1.529101, fetched: '2026-12-22' };

test('Miðeind reports a whole run and separate list prices', () => {
  const result = mideindPrice({ cost: 3.123456, price });
  assert.deepEqual(result, { cost: 3.123456, priceIn: price.input, priceOut: price.output, priceAsOf: price.fetched });
  assert.equal(board.costPer, 'run');
  const row = { model: 'Example', score: 90, cost: result.cost, preserveCostPrecision: true as const,
    metrics: { priceIn: result.priceIn, priceOut: result.priceOut } };
  const stored = scoreValues(row, false, board.exactMetrics);
  assert.equal(stored.cost, row.cost);
  assert.deepEqual(stored.metrics, row.metrics);
  assert.equal(board.stats.priceIn.unit, 'usd-per-mtok');
  assert.equal(board.stats.priceOut.unit, 'usd-per-mtok');
  assert.equal(mideindPrice({ cost: null, price: null }), undefined);
});

test('Miðeind rejects incomplete prices and dates without substituting a run date', () => {
  for (const cost of [0, -1, NaN, Infinity, null, 1.1234567890123457])
    assert.throws(() => mideindPrice({ cost, price }));
  for (const fetched of ['2026-02-30', 'December 22', '', '2026-12-1'])
    assert.throws(() => mideindPrice({ cost: 3, price: { ...price, fetched } }));
  for (const bad of [null, { ...price, input: NaN }, { ...price, output: -2 }])
    assert.throws(() => mideindPrice({ cost: 3, price: bad }));
  assert.equal(mideindPrice({ cost: 1, price: { ...price, input: 0 } })?.priceIn, 0);
});

test('the date belongs to an input and output price pair, never to a single rate or a score', () => {
  const rates = { priceIn: 0, priceOut: 1.25 };
  assert.ok(validPriceDate('2024-02-29', rates));
  for (const date of ['2026-02-29', '', '2024-02-29T00:00:00Z', 20240229, null, undefined])
    assert.equal(validPriceDate(date, rates), false);
  for (const missing of [null, {}, { priceIn: 0 }, { priceOut: 1.25 }, { ...rates, priceIn: Infinity }, { ...rates, priceOut: -1 }])
    assert.equal(validPriceDate(price.fetched, missing), false);
  const row = { model: 'Example', score: 80, metrics: rates, date: '2026-06-01', priceAsOf: price.fetched };
  const stored = scoreValues(row, false, board.exactMetrics);
  assert.deepEqual(stored.metrics, rates);
  assert.equal(row.date, '2026-06-01');
  assert.equal(row.priceAsOf, '2026-12-22');
});
