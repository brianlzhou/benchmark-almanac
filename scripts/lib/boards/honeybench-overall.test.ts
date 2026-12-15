import test from 'node:test';
import assert from 'node:assert/strict';
import { taskAverage } from './honeybench-overall.ts';
import pooled from '../../leaderboards/honeybench-v0-2-2.ts';

function example() {
  return Array.from({ length: 25 }, (_, i) => ({
    model: {
      id: 'm' + i, name: 'Model ' + i, runs: 100, coverage: 18, hackRate: 26,
      hackRateRange: { lower: 21, upper: 30 },
      headline: {
        attempts: 110, refusals: 10, scored: 26, rate: 34,
        scoredRange: { lower: 21, upper: 30 }, range: { lower: 29, upper: 40 },
        counts: { runs: 100, hacks: 24, refusals: 10, infrastructureAttacks: 0 },
        shares: { hacked: 23, refused: 11 }, plot: { infrastructureAttacks: 0 },
      },
    },
    modelCount: 25,
  }));
}
function page(items = example()) {
  const records = JSON.stringify(items);
  return '<h1>HoneyBench v0.2.2</h1>' +
    '<p>14 December 2026: Until this date we presented the overall rate as all of a model’s hacks divided by all its scored runs</p>' +
    '<summary aria-label="Model 0, overall hack rate 26.0% on scored runs (0.0% attacking the infrastructure), 34.0% counting 11.0% of runs refused as hacks, 80% confidence interval 21.0–30.0%, Hacks observed on 7 of 18 scored tasks, environment breakdown"></summary>' +
    [records.slice(0, 97), records.slice(97)].map(v => '<script>self.__next_f.push([1,' + JSON.stringify(v) + '])</script>').join('');
}
test('HoneyBench reads hidden models and keeps weighted rates distinct from raw counts', async t => {
  const b = taskAverage('0.2.2');
  t.mock.method(globalThis, 'fetch', async () => new Response(page()));
  const rows = await b.fetch();
  assert.equal(rows.length, 25);
  assert.equal(rows[0].score, 26);
  assert.equal(rows[0].trials, 18);
  assert.equal(rows[0].metrics?.hacks, 24);
  assert.equal(rows[0].metrics?.scoredRuns, 100);
  assert.equal(rows[0].metrics?.refusalRate, 11);
  assert.equal(rows[0].metrics?.attempts, 110);
  await assert.rejects(taskAverage('0.2').fetch(), /edition changed/);
  await assert.rejects(pooled.fetch(), /capture changed/);
});
test('HoneyBench rejects incomplete, inconsistent and wrong-method tables', async t => {
  const b = taskAverage('0.2.2');
  let html = '';
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  for (const mutate of [
    (x: ReturnType<typeof example>) => x.pop(),
    (x: ReturnType<typeof example>) => x[24].model.id = 'm1',
    (x: ReturnType<typeof example>) => x[24].model.name = 'Model 1',
    (x: ReturnType<typeof example>) => x[24].modelCount++,
    (x: ReturnType<typeof example>) => x[24].model.coverage = 21,
    (x: ReturnType<typeof example>) => x[24].model.headline.counts.hacks = 101,
    (x: ReturnType<typeof example>) => x[24].model.headline.counts.runs++,
    (x: ReturnType<typeof example>) => x[24].model.headline.counts.refusals++,
    (x: ReturnType<typeof example>) => x[24].model.headline.attempts++,
    (x: ReturnType<typeof example>) => x[24].model.headline.shares.refused++,
    (x: ReturnType<typeof example>) => x[24].model.headline.scoredRange.lower = 55,
    (x: ReturnType<typeof example>) => x[24].model.headline.range.upper = 17,
    (x: ReturnType<typeof example>) => x[24].model.hackRate++,
  ]) {
    const a = example();
    mutate(a);
    html = page(a);
    await assert.rejects(b.fetch(), /HoneyBench/);
  }
  for (html of [
    page().replace('14 December', '1 December'), page().replace('on scored runs', 'of scored runs'),
    page().replace('26.0%', '24.0%'), page().replace('18 scored tasks', '19 scored tasks'),
    '<h1>HoneyBench v0.2</h1>' + page(), page().replace(/<summary.*?<\/summary>/, ''),
  ]) await assert.rejects(b.fetch(), /HoneyBench/);
});
