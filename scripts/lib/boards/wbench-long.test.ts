import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wbenchLongRows, wbenchSnapshot } from '../../leaderboards/wbench-long.ts';

const layout = [
  "const columns = ['Excess', 'RRE', 'RTE', 'Speed', 'Idle', 'Revisit', 'Closed', 'Geometry', 'Drift', 'Quality', 'Degradation', 'Collapse', 'Runtime', 'Latency', 'Memory']",
  "const durations = { all: 'Overall', L1: '1 min', L2: '3 min', L3: '5 min', L4: '10 min', L5: '20 min', L6: '40 min', H: '60 min' }",
  "const modelGroups = [['keys', 'Action-conditioned'], ['pose', 'Pose-conditioned'], ['--', 'Reference']]",
  'const better = col => [0, 5, 6, 9].includes(col) ? -1 : 1',
  "const perTier = split.value === 'dev' ? 24 : 120",
  "perTier * 7 + ' sessions · All durations'",
  'model.scores[split.value][tier][col]', 'model.scores[split.value][key]',
].join('\n');

function fixture() {
  return Array.from({ length: 18 }, (_, i) => {
    function split(score: number) {
      const values = (overall: boolean) => Array.from({ length: overall ? 15 : 12 }, (_, j) =>
        i === 0 && [0, 7, 12, 13, 14].includes(j) ? null : j === 0 ? score : j);
      return { all: values(true), L1: values(false), L2: values(false), L3: values(false),
        L4: values(false), L5: values(false), L6: values(false), H: values(false) };
    }
    return {
      name: i ? 'Model ' + i : 'Static Baseline', size: i ? '2B' : '--', group: i === 0 ? '--' : i <= 6 ? 'keys' : 'pose',
      scores: { full: split(i - 2), dev: split(i + 20) },
    };
  });
}
const json = (data: unknown) => 'const models = ' + JSON.stringify(data);
const read = (data: ReturnType<typeof fixture>, page = layout) => wbenchSnapshot(json(data), page, '2026-12-23');

test('WBench-Long ranks Full only and preserves split, duration, reference and negative values', () => {
  const data = fixture();
  data[1].scores.dev.L1.fill(null, 7);
  const { rows, tables } = read(data);
  const studied = tables['wbench-long'];
  assert.equal(rows.length, 17);
  assert.equal(rows[0].score, -1);
  assert.equal(rows[0].metrics?.speed, 3);
  assert.equal(rows[0].metrics?.idle, 4);
  assert.equal(studied.length, 16);
  assert.equal(studied.find(t => t.key === 'dev-all')!.rows[0].values[0], 21);
  assert.deepEqual(studied.find(t => t.key === 'dev-l1')!.rows[0].values.slice(7), Array(5).fill(null));
  const control = studied.find(t => t.key === 'static-reference')!;
  assert.equal(control.rows.length, 16);
  assert.ok(control.columns.every(c => c.kind === 'stat' && c.better === null));
  assert.ok(studied.filter(t => t !== control).every(t => t.rows.length === 17));
  const legacy = data.map(m => ({ ...m, scores: m.scores.full }));
  assert.deepEqual(wbenchLongRows(json(legacy), layout.slice(0, layout.indexOf('const perTier')) +
    '840 sessions · All durations'), rows);
  assert.throws(() => wbenchSnapshot(json(legacy), layout, '2026-12-23'), /WBench-Long/);
});

test('WBench-Long rejects missing Full data, schema drift and changed timing runs', () => {
  for (const patch of [
    (d: ReturnType<typeof fixture>) => { d.pop(); },
    (d: ReturnType<typeof fixture>) => { d[2].name = d[1].name; },
    (d: ReturnType<typeof fixture>) => { d[1].scores.full.all[0] = null; },
    (d: ReturnType<typeof fixture>) => { d[1].scores.dev.all[12] = 99; },
    (d: ReturnType<typeof fixture>) => { d[1].scores.full.L1[7] = null; },
    (d: ReturnType<typeof fixture>) => { d[1].scores.dev.L3.pop(); },
    (d: ReturnType<typeof fixture>) => { d[0].scores.dev.L4[0] = 0; },
    (d: ReturnType<typeof fixture>) => { Object.assign(d[1].scores, { all: d[1].scores.dev.all }); },
  ]) {
    const d = fixture();
    patch(d);
    assert.throws(() => read(d), /WBench-Long/);
  }
  for (const change of ['24 : 120', 'L4: ', '5, 6, 9', 'Speed', 'split.value][tier]']) {
    assert.throws(() => read(fixture(), layout.replace(change, 'changed')), /WBench-Long/);
  }
});
