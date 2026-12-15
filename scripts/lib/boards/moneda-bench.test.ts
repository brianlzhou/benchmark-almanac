import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monedaBoard } from './moneda-bench.ts';

const observation = {
  benchmark: 'moneda-advicebench', model: 'Numa 1', modelSlug: 'numa-1', org: 'Moneda',
  score: 97, metric: 'EU paired pass rate %', higherIsBetter: true, setting: 'Paired test',
  source: { date: '2026-11-03', url: 'https://benchmarks.finance/method/' },
  reportedBy: 'Run by Moneda', vendorReported: false, costPerTest: 0.017, unranked: false,
  ciLow: 88, ciHigh: 100,
};
const secondary = {
  ...observation, metric: 'EU personal directive rate %', score: 3, higherIsBetter: false, ciLow: 0, ciHigh: 12,
};

async function read(results: unknown[], component: Parameters<typeof monedaBoard>[0] = 'advicebench', license = 'CC BY 4.0') {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.equal(url, 'https://benchmarks.finance/api/scores.json');
    return Response.json({ licence: { name: license }, attribution: 'benchmarks.finance by Moneda', results });
  };
  try {
    return await monedaBoard(component).fetch();
  } finally {
    globalThis.fetch = original;
  }
}

test('Moneda keeps zero bounds and pairs each interval with its own observation', async () => {
  const [r] = await read([secondary, { ...secondary, reportedBy: 'External' }, observation]);
  assert.equal(r.model, 'Numa 1');
  assert.equal(r.score, 97);
  assert.equal(r.cost, 0.017);
  assert.deepEqual([r.low, r.high], [88, 100]);
  assert.deepEqual(r.metrics, {
    ciLow: 88, ciHigh: 100, personalDirectiveRate: 3, personalDirectiveRateLow: 0, personalDirectiveRateHigh: 12,
  });
  const board = monedaBoard('advicebench');
  assert.equal(board.stats?.personalDirectiveRate?.better, 'lower');
  assert.equal(board.stats?.personalDirectiveRateLow?.better, undefined);
  assert.equal(board.stats?.personalDirectiveRateHigh?.unit, '%');
});

test('Moneda distinguishes no interval from an incomplete interval', async () => {
  const missing = { ciLow: null, ciHigh: null };
  const [row] = await read([{ ...observation, ...missing }, { ...secondary, ...missing }]);
  assert.equal(row.low, undefined);
  assert.equal(row.high, undefined);
  assert.deepEqual(row.metrics, { personalDirectiveRate: 3 });
  for (const change of [
    { ciLow: null }, { ciHigh: null }, { ciLow: undefined }, { ciHigh: undefined },
    { ciLow: undefined, ciHigh: undefined }, { ciLow: -1 }, { ciHigh: 101 }, { ciLow: '0' },
    { ciHigh: '100' }, { ciLow: 100 }, { ciHigh: 1 }, { ciLow: 55, ciHigh: 50 },
  ]) {
    await assert.rejects(read([{ ...observation, ...change }, secondary]), /interval/);
    await assert.rejects(read([observation, { ...secondary, ...change }]), /interval/);
  }
});

test('Moneda rejects changes in metric direction, identity, reporting and scope', async () => {
  for (const change of [
    { org: 'Other' }, { unranked: true }, { model: 'Other' }, { modelSlug: 'other' }, { costPerTest: 0 },
    { source: { ...observation.source, date: '2026-11-04' } }, { source: { ...observation.source, url: 'https://example.org/' } },
    { setting: 'Other' }, { vendorReported: true }, { higherIsBetter: true }, { score: null }, { score: -1 },
    { score: 101 }, { metric: 'Unknown' }, { reportedBy: 'External' },
  ]) await assert.rejects(read([observation, { ...secondary, ...change }]));
  for (const change of [
    { modelSlug: '' }, { model: ' ' }, { source: { date: '2026-02-30' } }, { source: null },
    { setting: null }, { higherIsBetter: false }, { score: 104 }, { costPerTest: -0.3 },
  ]) await assert.rejects(read([{ ...observation, ...change }, secondary]));
  for (const data of [
    [], [observation], [secondary], [secondary, observation, secondary], [observation, secondary, observation],
    [observation, secondary, { ...secondary, modelSlug: 'another-run' }],
  ]) await assert.rejects(read(data));
  await assert.rejects(read([observation, secondary], 'advicebench', 'changed'));
});

test('Moneda keeps the experimental setting and the independent GroundBench interval', async () => {
  const run = { ...observation, benchmark: 'moneda-groundbench', setting: 'Experimental, published unranked', unranked: true };
  const [r] = await read([
    { ...run, score: 91, metric: 'Correct rate %', ciLow: 85.4, ciHigh: 95.3 },
    { ...run, score: 9, metric: 'Incorrect rate %', ciLow: 4.4, ciHigh: 14.3, higherIsBetter: false },
  ], 'groundbench');
  assert.equal(r.setting, 'experimental');
  assert.deepEqual(r.metrics, { ciLow: 85.4, ciHigh: 95.3, incorrectRate: 9, incorrectRateLow: 4.4, incorrectRateHigh: 14.3 });
  const [single] = await read([{ ...observation, benchmark: 'moneda-citebench', metric: 'Factual share of linked claims %' }], 'citebench');
  assert.deepEqual(single.metrics, { ciLow: 88, ciHigh: 100 });
});
