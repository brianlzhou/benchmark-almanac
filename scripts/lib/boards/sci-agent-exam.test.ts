import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/sci-agent-exam.ts';

function fixture() {
  const keys = ['gpt-6-astra', 'claude-fable-5', 'claude-opus-5', 'kimi-k3', 'qwen-3.8-max',
    'gpt-5.6-sol', 'glm-5.3', 'claude-opus-4-8', 'deepseek-v4-pro', 'grok-4.6'];
  const groups = (sizes: Record<string, number>) => Object.entries(sizes).map(([key, n]) => ({ key, n, label: key }));
  const fields = groups({
    overall: 120, physics: 12, 'physics-sim': 11, 'scientific-computation': 13, 'data-science': 10, bioinformatics: 11,
    biology: 15, cs: 10, 'materials-science': 10, chemistry: 11, mathematics: 9, engineering: 8,
  });
  const types = groups({
    'code-generation': 20, 'end-to-end-analysis': 25, 'error-diagnosis': 11, 'hypothesis-validation': 16,
    'literature-synthesis': 10, 'result-interpretation': 10, 'tool-orchestration': 28,
  });
  const tasks = types.flatMap(t => Array<string>(t.n).fill(t.key));
  const coverage = Object.fromEntries(fields.slice(1).map(f => {
    const sample = tasks.splice(0, f.n);
    return [f.key, Object.fromEntries(types.map(t => [t.key, sample.filter(k => k === t.key).length]))];
  }));
  const models = keys.map(id => ({ id, name: id, cost: { usd: 2, usd_med: 1, out_tok: 12, turns: 2, min: 1, dpp: 0.1 } }));
  const scores = Object.fromEntries(keys.map(id => [id, Object.fromEntries([...fields, ...types].map(c =>
    [c.key, { p: 0.333, j: 0.888, c: 0.583, r: 0, tok: 12, cost: 2, turn: 2 }]))]));
  return {
    fields, task_types: types, coverage, models, scores,
    meta: { title: 'SCI-AGENT-EXAM', n_tasks: 120, n_models: 10, n_fields: 11, n_task_types: 7,
      pass_threshold: 0.95, harness: 'Claude Code (high effort)',
      combined_formula: 'Combined = 0.55·Programmatic + 0.45·LLM-Judge',
      pass_note: 'Pass@0.95 = per-task fraction of runs whose combined score ≥ 0.95, macro-averaged over tasks.' },
  };
}

test('SCI-AGENT-EXAM reads both groupings once and keeps the published Combined scores', async t => {
  const data = fixture();
  data.scores['gpt-6-astra'].physics.cost = 0;
  data.scores['gpt-6-astra']['code-generation'].r = 0.1;
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const { rows, tables } = await board.fetchWithTables!(s => s, '2026-12-17');
  assert.equal(request.mock.callCount(), 1);
  assert.equal(rows[0].metrics?.physics, 58.3);
  const [fields, types] = tables[board.benchmark];
  assert.deepEqual([fields.rows.length, types.rows.length], [110, 70]);
  assert.deepEqual(fields.rows[0].values, [33.3, 88.8, 0, 12, 0, 2, 12]);
  assert.deepEqual(types.rows[0].values, [33.3, 88.8, 10, 12, 2, 2, 20]);
  assert.equal(types.rows[0].model, 'gpt-6-astra');
  assert.equal(types.rows[0].setting, 'code-generation');
});

test('SCI-AGENT-EXAM rejects changed protocols, invalid cells and missing coverage', async t => {
  let data = fixture();
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const changes: ((d: typeof data) => void)[] = [
    d => { d.meta.pass_note = 'per run'; },
    d => { d.scores['kimi-k3'].physics.j = 1.1; },
    d => { d.scores['kimi-k3']['error-diagnosis'].tok = NaN; },
    d => { d.scores['kimi-k3'].chemistry.cost = -1; },
    d => { d.scores['kimi-k3'].biology.turn = Infinity; },
    d => { d.task_types[0].label = d.task_types[1].label; },
    d => { d.coverage.physics['code-generation']--; },
    d => { d.models.pop(); },
  ];
  for (const change of changes) {
    data = fixture();
    change(data);
    await assert.rejects(board.fetchWithTables!(s => s, '2026-12-17'));
  }
});
