import assert from 'node:assert/strict';
import test from 'node:test';
import { arcFeed, arcRows } from '../../leaderboards/arc-agi-2.ts';
import robot from '../../leaderboards/robomme-plus.ts';

test('ARC Prize admits the standalone Tiny Recursion Model only on its source dataset', async t => {
  let version = 'v1';
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, 'https://arcprize.org/media/data/leaderboard/' + version + '.json');
    const run = {
      datasetId: version + '_Semi_Private', modelId: 'trm-2025-10-07', providerId: 'bespoke',
      modelDisplayName: 'Tiny Recursion Model (TRM)', modelType: 'Custom', display: true, score: 0.1,
    };
    const variants = [{}, { modelId: 'unrelated' }, { providerId: 'Human' }, { display: false },
      { modelDisplayName: 'Team' }, { datasetId: 'other' }, { providerId: 'other' }];
    return Response.json({ evaluations: variants.map(v => ({ ...run, ...v })) });
  });
  for (const v of ['v1', 'v2', 'v3'] as const) {
    version = v;
    assert.ok(arcFeed(v).endsWith('/' + v + '.json'));
    assert.deepEqual((await arcRows(v)).map(r => r.score), v === 'v3' ? [] : [10]);
  }
});

test('RoboMME-Plus requires the 16 published tasks and accepts zero scores', async t => {
  const keys = Object.entries(robot.parts ?? {}).flatMap(([k, part]) =>
    typeof part !== 'string' && part.group === 'Task' ? [k] : []);
  assert.equal(keys.length, 16);
  const methods = Array.from({ length: 30 }, (_, i) => ({
    name: 'method ' + i, id: 'method-' + i, results: Object.fromEntries(keys.map(k => [k, 0])) as Record<string, number | null>,
  }));
  t.mock.method(globalThis, 'fetch', async () => Response.json({ methods }));
  assert.equal((await robot.fetch())[0].score, 0);
  const first = methods[0].results;
  for (const value of [null, -0.01, 1.01]) {
    first.BinFill = value;
    await assert.rejects(robot.fetch(), /task grid/);
  }
  delete first.BinFill;
  await assert.rejects(robot.fetch(), /task grid/);
  first.other = 1;
  await assert.rejects(robot.fetch(), /task grid/);
  delete first.other;
  first.BinFill = 1;
  assert.equal((await robot.fetch())[0].score, 6.25);
  methods.pop();
  await assert.rejects(robot.fetch(), /incomplete leaderboard/);
});
