import test from 'node:test';
import assert from 'node:assert/strict';
import { programBenchKaggle } from '../../leaderboards/programbench.ts';

function feed(value: number) {
  return { rows: Array.from({ length: 16 }, (_, i) => {
    const run = 'run-' + i;
    const result = { hasNumericResult: true, evaluationDate: '2026-12-13T04:31:29.1234567Z',
      numericResult: { value }, numericResultNullable: { value } };
    return {
      modelVersionName: 'Model ' + i, modelVersionSlug: 'model-' + i,
      modelVersionConfigName: ' ' + run, modelVersionConfigSlug: run,
      agentName: 'mini-swe-agent 2.4.6 (' + run + ')', agentSlug: 'agent-' + i,
      harnessName: 'mini-SWE-agent', harnessSlug: 'mini-swe-agent', candidateClass: 'agent',
      taskResults: [
        ...Array.from({ length: 200 }, (_, k) => ({ benchmarkTaskName: 'Task ' + k, result: { ...result } })),
        { benchmarkTaskName: '(Overall)', result },
      ],
    };
  }) };
}

test('ProgramBench keeps every Kaggle measure and joins different rankings by run', () => {
  const resolved = feed(0.135), almost = feed(0.705), passed = feed(0.8917948138650067);
  const target = almost.rows[0].taskResults[200].result;
  target.numericResult.value = target.numericResultNullable.value = 0.58;
  const zero = resolved.rows[0].taskResults[200].result;
  zero.numericResult.value = zero.numericResultNullable.value = 0;
  almost.rows.reverse();
  passed.rows[0].taskResults.reverse();
  const rows = programBenchKaggle(resolved, almost, passed);
  assert.equal(rows.length, 16);
  assert.deepEqual(rows[0], { model: 'Model 0', setting: 'run-0',
    harness: 'mini-SWE-agent 2.4.6', source: 'kaggle', date: '2026-12-13',
    score: 0, metrics: { almost: 58, testsPassed: 0.8917948138650067 * 100 } });
  assert.equal(rows[1].score, 13.5);
  assert.equal(rows[1].metrics?.almost, 70.5);
});

test('ProgramBench rejects missing tasks, duplicate runs and incompatible configurations', () => {
  const full = feed(0.1), passed = feed(0.8);
  const mutations: Array<(value: ReturnType<typeof feed>) => void> = [
    v => v.rows.pop(),
    v => { v.rows[1] = v.rows[0]; },
    v => { v.rows[0].agentSlug += '-other'; },
    v => { v.rows[0].modelVersionConfigSlug += '-other'; },
    v => { v.rows[0].harnessName = 'other'; },
    v => { v.rows[0].taskResults[200].result.evaluationDate = '2026-12-13T04:31:29.987Z'; },
    v => { v.rows[0].taskResults[200].benchmarkTaskName = 'Score'; },
    v => { v.rows[0].taskResults[0].benchmarkTaskName = '(Overall)'; },
    v => { v.rows[0].taskResults[0].benchmarkTaskName = 'Task 1'; },
    v => { v.rows[0].taskResults[0].benchmarkTaskName = 'Another task'; },
    v => { v.rows[0].taskResults[0].result.hasNumericResult = false; },
    v => { v.rows[0].taskResults[200].result.numericResultNullable.value = 0.25; },
    v => v.rows[0].taskResults.shift(),
  ];
  for (const change of mutations) {
    const almost = feed(0.5);
    change(almost);
    assert.throws(() => programBenchKaggle(full, almost, passed), /Review ProgramBench/);
  }
});

test('ProgramBench rejects fractions incompatible with a 200-task comparison', () => {
  for (const [solved, near, average] of [[5, 70, 80], [0.012, 0.5, 0.8], [0.1, 0.2, 0.1],
    [0.5, 0.1, 0.6], [-0.01, 0.1, 0.6], [0.2, 0.9, NaN]]) {
    assert.throws(() => programBenchKaggle(feed(solved), feed(near), feed(average)), /Review ProgramBench/);
  }
});

test('ProgramBench keeps the reference harness and only includes explicit agent versions', () => {
  const full = feed(0.1), almost = feed(0.5), passed = feed(0.75);
  for (const f of [full, almost, passed]) {
    f.rows[0].agentName = 'mini-swe-agent-2.4.6 run-0';
    f.rows[1].agentName = 'mini-swe-agent run-1 (none)';
  }
  const rows = programBenchKaggle(full, almost, passed);
  assert.equal(rows[0].harness, 'mini-SWE-agent 2.4.6');
  assert.equal(rows[1].harness, 'mini-SWE-agent');
  assert.equal(rows[1].setting, 'run-1');
  for (const f of [full, almost, passed]) f.rows[0].agentName = 'other-agent 2.4.6 run-0';
  assert.throws(() => programBenchKaggle(full, almost, passed), /agent name/);
});
