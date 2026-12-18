import test from 'node:test';
import assert from 'node:assert/strict';
import { sweRows, sweWindow } from './swe-rebench.ts';

const release = '2026-12-18';
const id = 'swe-rebench-2026-12';
const from = Date.parse('2026-07-01'), to = Date.parse('2026-11-01');
const key = from + ':' + to;
const sample = (count = 10) => Array.from({ length: count }, (_, i) => ({
  modelId: 'Model ' + i + '__tools', modelName: 'Model ' + i,
  release: { date: '2026-10-17', timestamp: Date.parse('2026-10-17') },
  meta: { developer: 'deepseek', instance_type: 'model' },
  taskRangeTimestamp: { from, to }, agentVersion: 'tools',
  rangeStats: Object.fromEntries(['all', 'go', 'java', 'python', 'rust', 'typescript'].map((k, j) => [k, { [key]: {
    resolvedRate: 82.66666666666667 - j, sem: 0.3333333333333336, passN: 87,
    instanceCosts: 3.9316845766666675, totalTokenUsage: 10893491.04, cachedTokenPercentage: 94.88,
  } }])),
}));
const read = (items: ReturnType<typeof sample>) => sweRows(items, [], id, () => 'mapped', release);

test('SWE-rebench keeps ranges apart and preserves precision, languages and the specific DeepSeek release', () => {
  const items = sample(12);
  items[0].modelName = 'DeepSeek-V4.1 Flash [max]';
  items[1].modelName = 'Claude Code';
  for (const item of items.slice(0, 2)) item.modelId = item.modelName + '__tools';
  items[1].meta = { developer: 'anthropic', instance_type: 'agent' };
  items[10].taskRangeTimestamp = { from: Date.parse('2026-05-15'), to: from };
  delete items[10].rangeStats.all[key];
  items[11].agentVersion = 'text';
  const { rows, tables } = read(items);
  assert.equal(rows.length, 10);
  assert.equal(rows[0].model, 'DeepSeek-V4.1-Flash-1017');
  assert.equal(rows[0].setting, 'max');
  assert.equal(rows[0].score, 82.7);
  assert.equal(rows[0].cost, 3.93);
  assert.equal(rows[0].trials, 3);
  assert.equal(rows[0].metrics?.passN, 87);
  assert.equal(rows[0].metrics?.passAt5, undefined);
  assert.equal(rows[0].metrics?.go, items[0].rangeStats.go[key].resolvedRate);
  assert.equal(rows[1].model, 'Claude Code');
  assert.equal(tables[id].length, 6);
  for (const t of tables[id]) {
    assert.equal(t.rows.length, 10);
    assert.equal(t.rows[1].model, undefined);
  }
  assert.deepEqual(tables[id][0].rows[0].values, Object.values(items[0].rangeStats.all[key]));
});

test('SWE-rebench rejects incomplete, ambiguous or malformed data', () => {
  const invalid: ((x: ReturnType<typeof sample>) => void)[] = [
    x => { x.pop(); },
    x => { x[1].modelName = x[0].modelName; },
    x => { x[1].modelName = 'DeepSeek-V4.1 Flash'; x[1].modelId = x[1].modelName + '__tools'; x[1].release = { date: '2026-12-14', timestamp: Date.parse('2026-12-14') }; },
    x => { x[2].release.timestamp++; },
    x => { x[2].modelId = 'Different release__tools'; },
    x => { x[2].taskRangeTimestamp.from++; },
    x => { x[2].release = { date: '2026-02-29', timestamp: Date.parse('2026-03-01') }; },
    x => { x[3].meta.instance_type = 'unknown'; },
    x => { x[4].rangeStats.java = {}; },
    x => { x[5].rangeStats.all[key].passN = 0; },
    x => { x[6].rangeStats.rust[key].sem = NaN; },
    x => { x[7].rangeStats.python[key].cachedTokenPercentage = 110; },
    x => { x[8].rangeStats.go[key].instanceCosts = -0.1; },
    x => { x[9].rangeStats.all[key].totalTokenUsage = 0; },
  ];
  for (const mutate of invalid) {
    const items = sample();
    mutate(items);
    assert.throws(() => read(items), String(mutate));
  }
  assert.throws(() => sweWindow('', id, () => undefined, release), /Missing or duplicate/);
  const altered = JSON.stringify({ problems: [], dates: { dates: [from, to] }, items: sample() });
  const push = 'self.__next_f.push([1,' + JSON.stringify(altered) + '])';
  assert.throws(() => sweWindow(push, id, () => undefined, release), /task set changed/);
  assert.throws(() => sweWindow(push + push, id, () => undefined, release), /duplicate/);
});
