import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/jevbench.ts';
import { makeResolver } from '../models.ts';

const run = (key: string, name: string, score: number | null) => ({
  name, key, measured_in: 'v1.6.1', method_status: 'v1.7', rescored_in: 'v1.7.0', board: 'api', listing: 'ranked',
  price: { kind: 'tariff', usd_per_1000_decisions: 0.1 }, capability: { eligible: false, score },
});
const medium = run('gpt-6-luna', 'GPT-6 Luna (default medium reasoning effort)', 98.4);
const low = run('gpt-6-luna-low', 'GPT-6 Luna (low reasoning effort)', 97.07);

test('JevBench separates measured effort and keeps identical runs stable across leaderboard releases', async (t) => {
  const systems = [medium, low, { ...run('sample', 'Example', 44), draw: { measured_on: '2026-11-11' } }, run('unscored', 'Unscored', null)];
  const data = { revision: 'v1.8.34', systems };
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const rows = await board.fetch();
  assert.equal(rows.length, 3);
  const resolve = makeResolver();
  assert.deepEqual(rows.slice(0, 2).map(r => resolve(r.model)?.id), ['gpt-6-luna', 'gpt-6-luna']);
  assert.match(rows[0].setting!, /^default medium reasoning effort;/);
  assert.match(rows[1].setting!, /^low reasoning effort;/);
  assert.equal(rows[0].date, undefined);
  assert.equal(rows[0].cost, 0.0001);
  assert.equal(rows[2].date, '2026-11-11');
  data.revision = 'v1.8.38';
  assert.deepEqual(await board.fetch(), rows);
  assert.match(board.headline!, /v1\.8\.38/);
});

test('JevBench rejects duplicate keys and invalid measurement dates', async (t) => {
  let systems: unknown[] = [medium, medium];
  t.mock.method(globalThis, 'fetch', async () => Response.json({ revision: 'v1.8.38', systems }));
  await assert.rejects(board.fetch(), /repeated/);
  systems = [{ ...medium, draw: { measured_on: '2026-02-30' } }];
  await assert.rejects(board.fetch(), /measurement day/);
  systems = [{ ...medium, measured_in: null }];
  await assert.rejects(board.fetch(), /Missing/);
});
