import { test } from 'node:test';
import assert from 'node:assert/strict';
import { passRates, realtimeTables, type Config } from './realtime-measures.ts';

test('Realtime-Bench samples without replacement and averages by task', () => {
  assert.deepEqual(passRates([0]), [0, 0, 0, 0, 0]);
  assert.deepEqual(passRates([1]), [33.33, 0, 0, 66.67, 100]);
  assert.deepEqual(passRates([2]), [66.67, 33.33, 0, 100, 100]);
  assert.deepEqual(passRates([3]), [100, 100, 100, 100, 100]);
  assert.deepEqual(passRates([0, 1, 2, 3]), [50, 33.33, 25, 66.67, 75]);
  for (const missing of [[], [-1], [0.5], [4]]) assert.throws(() => passRates(missing));
});

function fixture() {
  const configs: Record<string, Config> = {};
  for (let i = 0; i < 23; i++) {
    const id = 'system' + i;
    const n = i === 22 ? 30 : 50;
    const episodes: Config['entry']['episodes'] = Array.from({ length: n }, (_, j) =>
      ({ task: 'task' + j, category: j < 30 ? 'web' : 'game' }));
    configs[id] = {
      tasks: Object.fromEntries(episodes.map(e => [e.task, e.category === 'web' ? [1, 0, 0] : [1, 1, 1]])),
      trials: Object.fromEntries(episodes.map(e => [e.task, [0, 1, 2].map(k => ({ solved: !k || e.category === 'game' }))])),
      runCounts: [n, n, n],
      entry: {
        id, name: id, model: id, scope: n === 30 ? 'web-only' : undefined, effort: 'low', cohort: 'harbor-three-run',
        episodes, total: 50, latencyMean: 3, latencySamples: n, latencyP50: 2, latencyP95: 4,
        categories: {
          web: { total: 30, solved: 0, latencyMean: 3, latencySamples: 30 },
          game: { total: n - 30, solved: 0, latencyMean: 3, latencySamples: n - 30 },
        },
      },
    };
  }
  return configs;
}

const separate = 'd="2026-12-16",runs=[{id:"skydive",model:"skydive",name:"Skydive",effort:"default",' +
  'cohort:"single-run",singleRun:!0,solved:25,scored:50,total:50,score:50,latencyMean:3,latencySamples:14,' +
  'outcomes:{' + Array.from({ length: 50 }, (_, i) => 'task' + i + ':{solved:!' + i % 2 + '}').join(',') + '},' +
  'categories:{web:{total:30,solved:15,latencyMean:3,latencySamples:10},game:{total:20,solved:10,latencyMean:3,latencySamples:4}}}],' +
  'table={updated:d,entries:runs}';
const read = (c: Record<string, Config>, js = separate) =>
  realtimeTables(c, js, '2026-11-13', '2026-12-17', name => name);

test('Realtime-Bench separates the web subset and the single-run result', () => {
  const tables = read(fixture());
  const [all, web, tasks, game, games, single] = tables;
  assert.deepEqual(tables.map(t => t.rows.length), [22, 23, 23, 22, 22, 1, 1]);
  assert.deepEqual(all.rows[0].values.slice(0, 3), [40, 80, 100]);
  assert.deepEqual(web.rows[22].values.slice(0, 5), [33.33, 0, 0, 66.67, 100]);
  assert.equal(web.rows[22].model, undefined);
  assert.deepEqual(tasks.rows[22].values, Array(30).fill(1));
  assert.equal(game.rows[0].values[0], 100);
  assert.deepEqual(games.rows[0].values, Array(20).fill(3));
  assert.deepEqual(single.rows[0].values, [50, 25, 15, 10, 3, 14, 3, 10, 3, 4]);
  assert.equal(tables[6].rows[0].values.length, 50);
  assert.equal(tables[6].rows[0].values.filter(Boolean).length, 25);
  assert.match(single.locator, /2026-12-16/);
  assert.match(all.locator, /2026-11-13/);
});

test('Realtime-Bench refuses partial runs, contradictory trials and unrelated dates', () => {
  const changes: ((c: Config) => void)[] = [
    c => { c.runCounts[2]--; },
    c => { c.tasks.task0[1] = null; },
    c => { c.trials.task0[0].solved = false; },
    c => { c.entry.episodes[1].task = 'task0'; },
    c => { c.entry.episodes[2].category = 'game'; },
    c => { c.entry.latencySamples--; },
    c => { c.entry.latencyP95 = 0; },
  ];
  for (const change of changes) {
    const data = fixture();
    change(data.system1);
    assert.throws(() => read(data), /Realtime-Bench/);
  }
  const c = fixture();
  for (const js of ['', separate + ',' + separate, separate.replace('updated:d', 'updated:b'),
    separate.replace('entries:runs', 'entries:other'), separate.replace('12-16', '12-21'),
    separate.replace('solved:25', 'solved:24'), separate.replace('singleRun:!0', 'singleRun:false'),
    separate.replace('task0:{solved:!0}', 'task0:{solved:!1}'), separate.replace('task0:', 'foreign:'), separate.replace('id:"skydive"', 'id:"other"'),
    separate.replace('singleRun:!0', 'domains:{},singleRun:!0')])
    assert.throws(() => read(c, js), /Realtime-Bench/);
});
