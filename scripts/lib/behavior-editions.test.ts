import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import challenge from '../leaderboards/behavior-challenge-2026.ts';
import { dataPath, readJson } from './util.ts';
import type { Benchmark, Gym } from '../../src/lib/types.ts';
import type { MeasureTables } from '../../src/lib/measure-tables.ts';
import type { BoardRead } from '../../src/lib/board-updates.ts';
import { computeGymRows } from '../../src/lib/gym-analytics.ts';

const suite = 'behavior-1k';
const editions = ['behavior-challenge-2025', 'behavior-challenge-2026'];

test('BEHAVIOR challenge submissions belong to their year, outside the 1,000-activity suite', () => {
  const { boards } = readJson<{ boards: Record<string, BoardRead> }>(dataPath('scores', 'leaderboards.json'));
  const shard = readJson<{ rows: string[][]; others: string[][] }>(dataPath('scores', 'rows', 'b.json'));
  const benchmarks = readJson<Benchmark[]>(dataPath('benchmarks.json')).filter(b => b.id === suite || editions.includes(b.id));
  const gym = readJson<Gym[]>(dataPath('gyms.json')).find(g => g.id === 'omnigibson');
  const facets = readJson<{ benchmarks: Record<string, { environment: string[]; basedOn?: string[] }> }>(dataPath('facets.json')).benchmarks;
  assert.ok(gym);
  assert.equal(gym.benchmarkId, suite);
  assert.equal(benchmarks.length, 3);
  assert.equal(benchmarks.find(b => b.id === suite)?.links?.leaderboard, undefined);
  assert.ok(!existsSync(new URL('../leaderboards/behavior-1k.ts', import.meta.url)));
  assert.ok(!Object.hasOwn(boards, suite));
  for (const rows of [shard.rows, shard.others]) assert.ok(!rows.some(r => r[0] === suite));

  const [row] = computeGymRows({ gyms: [gym], benchmarks, boards, github: {}, areaOf: () => 'robotics' });
  assert.equal(row.linkedCount, 3);
  for (const b of benchmarks) {
    assert.equal(b.envId, gym.id);
    assert.ok(facets[b.id].environment.includes('simulator:OmniGibson'));
    const linked = row.linkedBenchmarks.find(item => item.id === b.id);
    assert.equal(linked?.gymScope, b.id === suite ? 'eval-split' : 'built-on');
    assert.equal(linked?.hasBoard, b.id !== suite);
    if (b.id !== suite) assert.ok(facets[b.id].basedOn?.includes(suite));
  }
  assert.equal(challenge.benchmark, 'behavior-challenge-2026');
  assert.equal(boards[challenge.benchmark].feed, challenge.feed);
  assert.equal(benchmarks.find(b => b.id === challenge.benchmark)?.links?.leaderboard, challenge.url);
});

test('BEHAVIOR-1K preserves the paper’s activities, physics settings and Q scores separately', () => {
  const tables = readJson<MeasureTables>(dataPath('measure-tables.json'))[suite];
  const byKey = new Map(tables.map(t => [t.key, t]));
  const success = byKey.get('corl-2022-success');
  const efficiency = byKey.get('corl-2022-efficiency');
  const physics = byKey.get('corl-2022-physics');
  const progress = byKey.get('expanded-2024-q');
  assert.ok(success && efficiency && physics && progress);
  for (const table of [success, efficiency, physics]) assert.match(table.source, /^https:\/\/proceedings\.mlr\.press\/v205\/li23a\/li23a\.pdf#/);
  assert.match(progress.source, /2403\.09227v1#A6\.T13$/);
  for (const table of [success, physics, progress]) {
    assert.deepEqual(table.columns.filter(c => c.kind === 'score').map(c => c.name), ['StoreDecoration', 'CollectTrash', 'CleanTable']);
    assert.equal(table.rows.length, 3);
  }
  assert.equal(success.rows.find(r => r.label === 'RL-Prim.Hist.')?.values[2], 0.63);
  assert.equal(progress.rows.find(r => r.label === 'RL-Prim.Hist.')?.values[2], 0.68);
  assert.ok(efficiency.columns.every(c => c.kind === 'stat' && c.better === null));
  assert.ok(physics.rows.every(r => r.label === 'RL-Prim.' && r.setting));
  assert.equal(new Set(physics.rows.map(r => r.setting)).size, 3);
});
