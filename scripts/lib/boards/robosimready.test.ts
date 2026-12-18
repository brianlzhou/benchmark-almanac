import assert from 'node:assert/strict';
import test from 'node:test';
import { launchers, readRoboSimReady, roboBoardRows, type Summary } from './robosimready.ts';

function fixture(): Pick<Summary, 'agents' | 'rows'> {
  const agents = Object.fromEntries(Object.keys(launchers).map(id => [id, id]));
  const rows = (['mujoco', 'isaac'] as const).flatMap(engine => Object.keys(agents).map((agent): Summary['rows'][number] => ({
    agent, engine, split: agent === 'gpt-6-astra' ? 'private' : 'all', source: 'tables/main.tex', budget: 45,
    overall: agent === 'gpt-6-astra' ? 99 : 43.4, ci: agent === 'gpt-6-astra' ? null : [40.5, 46.5],
    tracks: { scenes: { score: 34.7 }, objects: { score: 67.3 }, demos: { score: 28.2 } },
    cost: { minutes: 7.6, input_million: 1.7, output_thousand: 29.3, usd: 1.09 }, coverageFlags: [],
  })));
  return { agents, rows };
}

test('RoboSimReady keeps both simulators and the CLI, excluding private-only runs', () => {
  const d = fixture();
  d.rows[0].tracks.scenes.score = 0;
  const rows = roboBoardRows(d);
  assert.equal(rows.length, 12);
  assert.deepEqual(rows.filter(r => r.model === 'claude-opus-5-5').map(r => r.setting),
    ['MuJoCo 4.0.0, 45 min', 'Isaac Sim 6.2, 45 min']);
  assert.ok(!rows.some(r => r.model === 'gpt-6-astra'));
  assert.deepEqual(rows.map(r => r.harness), rows.map(r => launchers[r.model]));
  assert.equal(rows[0].score, 43.4);
  assert.equal(rows[0].metrics?.scenes, 0);
  assert.deepEqual([rows[0].low, rows[0].high, rows[0].cost, rows[0].tokens], [40.5, 46.5, 1.09, 29300]);
});

test('RoboSimReady rejects missing, duplicate or changed sessions', () => {
  for (const change of [
    { agent: 'gpt-6-astra' }, { agent: 'gpt-6.1-sol' }, { agent: 'unknown' }, { budget: 30 },
    { ci: null }, { ci: [44, 45] as [number, number] }, { coverageFlags: ['objects.geometry'] },
    { source: 'tables/main_public.tex' }, { overall: NaN }, { overall: -1 },
  ]) {
    const d = fixture();
    Object.assign(d.rows[0], change);
    assert.throws(() => roboBoardRows(d), /RoboSimReady: review/);
  }
  const d = fixture();
  d.rows.shift();
  assert.throws(() => roboBoardRows(d), /complete runs/);
});

test('RoboSimReady rejects a replacement page without the reviewed controls', async () => {
  let calls = 0;
  await assert.rejects(readRoboSimReady(async () => { calls++; return 'Unavailable'; }), /review project page/);
  assert.equal(calls, 1);
});
