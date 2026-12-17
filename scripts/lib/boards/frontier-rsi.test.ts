import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { frontierRows } from '../../leaderboards/frontier-rsi.ts';

function fixture() {
  const categories = ['pretrain', 'posttrain', 'inference', 'kernels'].map(id => ({ id }));
  const names = Array.from({ length: 18 }, (_, i) => 'Model ' + i);
  const cost = { total_usd: 1234.56, tasks_with_cost: 26, tasks_imputed: 1, trials_without_cost: 4, estimated: 8, rebuilt: 2 };
  const models = Object.fromEntries(names.map(name => [name, { cost: { ...cost } }]));
  const tasks = Object.keys(board.parts!).filter(k => k.startsWith('task:')).map((k, i) => {
    const id = k.slice(5);
    const category = categories[i < 5 ? 0 : i < 13 ? 1 : i < 18 ? 2 : 3].id;
    const updated = id.startsWith('pt-') || ['speculative-draft-training', 'bulk-inference', 'separated-prefill-and-decode'].includes(id);
    return {
      id, category, anchor_from: updated ? 'v1.1' : 'v1',
      models: names.map(model => ({
        model, effort: 'max', harness: 'Test', avg: i === 0 ? 0.25 : 0,
        trials: [
          { reward: i === 0 ? 1 : 0, status: 'success' },
          { reward: 0, status: 'success', invalid: 'invalid after review' },
          { reward: 0, status: 'failed' },
          { reward: 0, status: 'success' },
        ],
      })),
    };
  });
  return { categories, tasks, models, stats: { tasks: 27, models: 18, agent_trials: 1944 } };
}
const source = (d: ReturnType<typeof fixture>) => 'window.FRSI = ' + JSON.stringify(d) + ';\n';

test('FrontierRSI averages four published rewards including zeros, then weights each task equally', () => {
  const d = fixture();
  d.tasks[0].models.reverse();
  const rows = frontierRows(source(d));
  assert.equal(rows.length, 18);
  const [row] = rows;
  assert.equal(row.trials, 4);
  assert.equal(row.score, 0.93);
  assert.equal(row.metrics?.['area:pretrain'], 5);
  assert.equal(row.metrics?.['task:model-shape-efficiency'], 25);
  assert.equal(row.metrics?.['task:language-model-optimizer'], 0);
  assert.equal(row.cost, 1234.56);
  assert.ok(row.preserveCostPrecision);
  assert.equal(row.metrics?.imputed, 1);
  assert.equal(row.metrics?.withoutCost, 4);
});

test('FrontierRSI rejects changed coverage, calibration, configurations and incomplete trial data', () => {
  const changes: ((d: ReturnType<typeof fixture>) => unknown)[] = [
    d => d.tasks.pop(),
    d => d.tasks[1].id = d.tasks[0].id,
    d => d.tasks[0].category = 'kernels',
    d => d.tasks[0].anchor_from = 'v1.1',
    d => d.stats.agent_trials--,
    d => d.tasks[0].models.pop(),
    d => d.tasks[0].models[0].model = 'Model 1',
    d => d.tasks[0].models[0].effort = 'high',
    d => d.tasks[0].models[0].harness = 'Other',
    d => d.tasks[0].models[0].trials.length = 2,
    d => d.tasks[0].models[0].trials[0].status = 'running',
    d => d.tasks[0].models[0].trials[0].reward = 1.1,
    d => d.tasks[0].models[0].trials[0].status = 'failed',
    d => d.tasks[0].models[0].trials[0].invalid = 'invalid after review',
    d => d.tasks[0].models[0].avg = 0.5,
    d => d.models['Model 0'].cost.tasks_with_cost = 27,
    d => d.models['Model 0'].cost.total_usd = -1,
  ];
  for (const change of changes) {
    const d = fixture();
    change(d);
    assert.throws(() => frontierRows(source(d)), /FrontierRSI/, String(change));
  }
  assert.throws(() => frontierRows(source(fixture()).replace('FRSI', 'OTHER')), /window\.FRSI/);
});
