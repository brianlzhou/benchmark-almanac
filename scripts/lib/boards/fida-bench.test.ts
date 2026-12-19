import assert from 'node:assert/strict';
import test from 'node:test';
import { fullSetRates } from '../../leaderboards/fida-bench.ts';

function syntheticTable() {
  const agents = [
    'GPT-5.6-luna', 'GPT-6-luna', 'GPT-6.1-sol', 'GPT-6.2-sol', 'Kimi K3.1 Pro', 'Gemini 4 Argon',
    'Gemini 4 Hydrogen', 'DeepSeek V4.1 Flash', 'Qwen3.8-max', 'Qwen3.8-flash', 'Claude Haiku 5.5', 'Claude Opus 5.5',
  ];
  return [
    ['Agent', 'left-undone', 'over-touch', 'stand-in', 'open-point-resolved', 'All'],
    ...agents.map(model => [model, '0%', '21%', '100%', '60%', '37%']),
    ['Mean', '0%', '21%', '100%', '60%', '37%'],
  ];
}

test('FIDA-Bench reads All directly and keeps the harness and reasoning effort with the agent', () => {
  const grid = syntheticTable();
  [grid[1], grid[5]] = [grid[5], grid[1]];
  const rows = fullSetRates(grid);
  assert.equal(rows.length, 12);
  assert.deepEqual(rows[0], {
    model: 'Kimi K3.1 Pro', harness: 'Kimi Code 2.3.3', agentOrg: 'moonshot', setting: 'high', score: 37,
    metrics: { leftUndone: 0, overTouch: 21, standIn: 100, openPointResolved: 60 },
  });
  assert.equal(rows[4].harness, 'Codex 0.152.1');
  assert.equal(rows[4].setting, 'medium');
  assert.ok(!rows.some(r => r.model === 'Mean'));
});

test('FIDA-Bench rejects changes to coverage, split, category order or units', () => {
  for (const [i, j, value] of [
    [0, 2, 'stand-in'], [0, 5, 'Challenging'], [1, 0, 'Claude Fable 5.2'], [1, 0, 'GPT-6-luna'],
    [1, 1, '—'], [1, 2, '101%'], [1, 5, '37'], [13, 0, 'Another agent'],
  ] as const) {
    const grid = syntheticTable();
    grid[i][j] = value;
    assert.throws(() => fullSetRates(grid), /FIDA-Bench/);
  }
  const grid = syntheticTable();
  grid[3].pop();
  assert.throws(() => fullSetRates(grid), /FIDA-Bench/);
  assert.throws(() => fullSetRates(syntheticTable().slice(0, -1)), /FIDA-Bench/);
});
