import assert from 'node:assert/strict';
import test from 'node:test';
import board, { projectRobotsLastExam } from '../../leaderboards/robots-last-exam.ts';
import { scoreValues } from '../score-precision.ts';

function sample() {
  const sub = [
    ['claude-fable-5-2', 'Claude Fable 5.2', 'claude'],
    ['claude-opus-5-5', 'Claude Opus 5.5', 'claude'],
    ['gpt-6.2-astra', 'GPT-6.2 Astra', 'openai'],
    ['gemini-4-carbon', 'Gemini 4 Carbon', 'gemini'],
    ['gpt-6-astra', 'GPT-6 Astra', 'openai'],
    ['qwen4-max', 'Qwen4-Max', 'qwen'],
    ['kimi-k3.1-pro', 'Kimi K3.1 Pro', 'kimi'],
    ['deepseek-v4-1-flash-261017', 'DeepSeek V4.1 Flash', 'deepseek'],
    ['minimax-m3.1-flash', 'MiniMax M3.1-Flash', 'minimax'],
  ].map(([id, name, brand], index) => ({
    id, name, brand, rate: index * 1.25, cost: 0.7, tokens: 2, meanMinutes: 4, meanSimMinutes: 1.045575,
  }));
  const long = sub.map((s, i) => ({
    ...s, n: 16, rate: i === 0 ? 31.25 : 0, cost: 3.123456, tokens: 3, meanMinutes: 322.12823523552936,
    coverage: { wall: 8, sim: 8, cost: i === 1 ? 0 : 8, tokens: i === 1 ? 0 : 8 },
    ...(i === 3 ? {
      recordedSdkTokens: 24_000_000, costNote: 'Google API list-price estimate',
      timingNote: 'Six timings come from terminal reports. Two use the last observed native clocks.',
    } : {}),
  }));
  const embodied = { bestCompleted: 0, totalWorkflows: 16, modelCount: 9,
    workflowRateByModel: Object.fromEntries(long.map(m => [m.id, 0])) };
  return { long, sub, embodied };
}
type Sample = ReturnType<typeof sample>;
function project({ long, sub, embodied }: Sample, resolve = (name: string): string | undefined =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-')) {
  return projectRobotsLastExam(long, sub, embodied, resolve, '2026-12-18');
}

test('Robots’ Last Exam keeps workflow and subtask units, distinct denominators and source precision', () => {
  const data = sample();
  data.sub.reverse();
  const { rows, tables } = project(data);
  assert.equal(rows.length, 9);
  assert.equal(rows[0].score, 31.25);
  assert.equal(rows[0].setting, 'Agent mode');
  assert.equal(rows[0].tokens, undefined);
  assert.equal(rows[1].score, 0);
  assert.equal(rows[1].metrics?.subtaskSuccess, 1.25);
  assert.equal(rows[1].metrics?.tokenReports, 0);
  assert.equal(rows[1].metrics?.costReports, 0);
  assert.equal(rows[3].metrics?.recordedSdkTokens, 24_000_000);
  const kept = scoreValues(rows[0], false);
  assert.equal(kept.cost, 3.123456);
  assert.deepEqual(kept.metrics, {
    workflowTokens: 3, workflowMinutes: 322.12823523552936, workflowSimMinutes: 1.045575,
    workflowCount: 16, costReports: 8, tokenReports: 8, wallReports: 8, simReports: 8,
    subtaskSuccess: 0, subtaskCost: 0.7, subtaskTokens: 2, subtaskMinutes: 4, subtaskSimMinutes: 1.045575,
  });
  assert.deepEqual(Object.keys(board.parts!), ['subtaskSuccess']);
  assert.deepEqual([board.chart?.x.key, board.chart?.y.key], ['subtaskCost', 'subtaskSuccess']);
  const [table] = tables['robots-last-exam'];
  assert.equal(table.key, 'embodied-workflows');
  assert.equal(table.rows.length, 9);
  assert.ok(table.rows.every(r => r.values[0] === 0 && r.setting === 'Embodied mode'));
});

test('Robots’ Last Exam keeps a new embodied score separate from the primary ranking', () => {
  const data = sample();
  data.embodied.workflowRateByModel['qwen4-max'] = 12.5;
  data.embodied.bestCompleted = 2;
  const { rows, tables } = project(data);
  assert.equal(rows[5].score, 0);
  assert.deepEqual(tables['robots-last-exam'][0].rows[5],
    { label: 'Qwen4-Max', model: 'qwen4-max', setting: 'Embodied mode', values: [12.5] });
});

test('Robots’ Last Exam rejects incomplete, swapped and ambiguous model identities', () => {
  for (const edit of [
    ({ sub }: Sample) => sub.pop(),
    ({ long }: Sample) => long[0].brand = 'other',
    ({ sub }: Sample) => sub[0].id = sub[1].id,
    ({ long }: Sample) => long[2].name = long[0].name,
    ({ long }: Sample) => long[7].id = 'deepseek-v4-1-flash',
    ({ embodied }: Sample) => delete embodied.workflowRateByModel['gpt-6.2-astra'],
    ({ embodied }: Sample) => embodied.modelCount++,
  ]) {
    const data = sample();
    edit(data);
    assert.throws(() => project(data), /Robots’ Last Exam/);
  }
  assert.throws(() => project(sample(), () => 'one'), /duplicate catalog model/);
});

test('Robots’ Last Exam rejects changes to units, denominators, fields, coverage and notes', () => {
  const bad: Array<(s: Sample) => unknown> = [
    s => s.long[0].n = 32, s => s.long[0].rate = 0.3125, s => s.sub[1].rate = 101,
    s => s.sub[1].rate = 0.5, s => s.sub[1].rate = NaN,
    s => s.long[0].meanMinutes = Infinity, s => s.sub[2].tokens = -1,
    s => s.long[1].cost = 1.2345678901234567,
    s => s.long[2].coverage.wall = 17, s => s.long[1].coverage.sim = 2.5,
    s => s.long[3].recordedSdkTokens = 1, s => s.long[3].timingNote = 'changed',
    s => s.long[3].costNote = 'changed', s => s.long[3].coverage.tokens = 7,
    s => Reflect.deleteProperty(s.sub[1], 'cost'), s => Object.assign(s.sub[2], { newField: 42 }),
    s => Object.assign(s.sub[2], { cost: null }), s => Object.assign(s.long[1], { rate: '0' }),
    s => s.embodied.workflowRateByModel['qwen4-max'] = 0.0625,
    s => s.embodied.totalWorkflows = 1, s => s.embodied.bestCompleted = 1,
  ];
  for (const edit of bad) {
    const data = sample();
    edit(data);
    assert.throws(() => project(data), /Robots’ Last Exam/);
  }
});
