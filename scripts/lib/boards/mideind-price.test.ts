import assert from 'node:assert/strict';
import test from 'node:test';
import board, { mideindPrice } from '../../leaderboards/icelandic-llm-leaderboard-v2.ts';
import { scoreValues } from '../score-precision.ts';

const price = { input: 0.125402, output: 1.529101, fetched: '2026-12-22' };

test('Miðeind reports a whole run and separate list prices', () => {
  const result = mideindPrice({ cost: 3.123456, price });
  assert.deepEqual(result, { cost: 3.123456, priceIn: price.input, priceOut: price.output });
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
