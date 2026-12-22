import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readGdpvalKaggle } from '../../leaderboards/gdpval-kaggle.ts';
import { checkRetainedRuns } from '../board-identities.ts';
import rattle from '../../leaderboards/rattlebench-upgrade-review.ts';

const evaluated = { hasEvaluationDate: true, evaluationDate: '2026-12-19T00:10:00Z' };

function numeric(value: number, unevenConfidenceInterval?: { minus: number; plus: number }) {
  const n = { value, hasConfidenceInterval: false, hasUnevenConfidenceInterval: !!unevenConfidenceInterval, unevenConfidenceInterval };
  return { ...evaluated, resultCase: 'numericResult', hasNumericResult: true, hasBooleanResult: false,
    numericResult: n, numericResultNullable: structuredClone(n) };
}

function gdpval() {
  const metric = (benchmarkTaskName: string, benchmarkTaskSlug: string, value: number, interval?: { minus: number; plus: number }) => ({
    benchmarkTaskName, benchmarkTaskSlug, result: numeric(value, interval), hasTaskVersion: false,
    taskVersion: 0, resultType: 'metric', displayType: interval ? 'rawValues' : 'counts',
  });
  const rows = Array.from({ length: 13 }, (_, i) => ({
    modelVersionName: 'Model ' + i, modelVersionSlug: 'model-' + i, candidateClass: 'modelVersionConfig',
    modelVersionConfigName: 'Model ' + i + ' High', modelVersionConfigNameNullable: 'Model ' + i + ' High',
    modelVersionConfigSlug: 'model-' + i + '-high', modelVersionConfigSlugNullable: 'model-' + i + '-high',
    hasModelVersionConfigName: true, hasModelVersionConfigSlug: true,
    taskResults: [
      metric('Draws', 'elo-draws-computed', 0), metric('Wins', 'elo-wins-computed', 13),
      metric('Losses', 'elo-losses-computed', 4), metric('Elo', 'elo-computed', 1864.37, { minus: 74, plus: 73.08 }),
    ],
  }));
  return { rows };
}

test('GDPval keeps the effort, both margins, counts and decimal endpoints', () => {
  assert.deepEqual(readGdpvalKaggle(gdpval())[0], {
    model: 'Model 0', setting: 'High', score: 1864.37, low: 1790.37, high: 1937.45,
    metrics: { wins: 13, losses: 4, draws: 0, marginBelow: 74, marginAbove: 73.08 },
    date: '2026-12-19', preserveSourceNumbers: true,
  });
});

test('GDPval rejects duplicate, ambiguous or incomplete data', () => {
  const data = gdpval();
  assert.throws(() => readGdpvalKaggle({ ...data, nextPageToken: 'more' }), /pagination/);
  assert.throws(() => readGdpvalKaggle({ rows: [...data.rows, data.rows[0]] }), /duplicate/);
  assert.throws(() => readGdpvalKaggle({ rows: data.rows.slice(1) }), /too few/);
  data.rows[0].taskResults[3].result.numericResult.unevenConfidenceInterval!.plus = -1;
  assert.throws(() => readGdpvalKaggle(data), /invalid/);
});

test('RattleBench keeps false grades and checks the full task set', async t => {
  const common = { hasTaskVersion: true, taskVersion: 1, taskVersionNullable: 1, resultType: 'task' };
  const tasks = Object.keys(rattle.parts!).map(key => ({
    ...common, benchmarkTaskName: key, benchmarkTaskSlug: '/benchmarks/tasks/devpratapsingh05/' + key,
    displayType: 'percentages', result: { ...evaluated, resultCase: 'booleanResult', hasBooleanResult: true,
      hasNumericResult: false, booleanResult: false, booleanResultNullable: false },
  }));
  const overall = { ...common, benchmarkTaskName: '(Overall)', benchmarkTaskSlug: '', displayType: 'rawValues', result: numeric(0) };
  const rows = Array.from({ length: 11 }, (_, i) => ({
    modelVersionName: 'Model ' + i, modelVersionSlug: 'model-' + i,
    candidateClass: 'modelVersion', taskResults: [...tasks, overall],
  }));
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ rows })));
  const [first] = await rattle.fetch();
  assert.equal(first.score, 0);
  assert.deepEqual(Object.values(first.metrics!), [0, 0, 0, 0, 0, 0]);
  // A partial extra entry cannot disappear silently behind the 11 complete ones.
  const added = structuredClone(rows[0]);
  Object.assign(added, { modelVersionName: 'Another', modelVersionSlug: 'another' });
  rows.push(added);
  added.taskResults[0].result.resultCase = 'none';
  await assert.rejects(rattle.fetch(), /partial/);
  rows.pop();
  tasks[0].result.evaluationDate = '2026-12-18T04:00:00Z';
  await assert.rejects(rattle.fetch(), /mixed evaluation dates/);
  tasks[0].result.evaluationDate = evaluated.evaluationDate;
  tasks[0].taskVersion = tasks[0].taskVersionNullable = 2;
  await assert.rejects(rattle.fetch(), /task set changed/);
});

test('a larger board still needs every previous participant and setting', () => {
  const row = (model: string, setting: string | null, run = '2026-12-19') =>
    ['sample', model, setting, null, 12, '2025-02-03', null, null, {}, { run }] as const;
  const day = '2026-12-22';
  const before = { rows: [row('A', 'High'), row('B', null)] };
  const incoming = (rows: ReturnType<typeof row>[]) => checkRetainedRuns(before, { rows }, day);
  assert.throws(() => incoming([row('C', 'High'), row('B', null)]), /lost a participant/);
  assert.throws(() => incoming([row('A', null), row('B', null), row('C', 'Low')]), /setting/);
  assert.throws(() => incoming([row('A', 'High', '2026-12-18'), row('B', null)]), /backwards/);
  assert.throws(() => incoming([row('A', 'High', '2026-12-23'), row('B', null)]), /future/);
  assert.doesNotThrow(() => incoming([row('B', null), row('A', 'High', day), row('A', 'Low'), row('C', null)]));
});

test('GDPval rejects a missing metric result, a zoneless date and an extra Boolean grade', () => {
  for (const mutation of [{ resultCase: 'none' }, { evaluationDate: '2026-12-19T00:10:00' }, { booleanResultNullable: true }]) {
    const data = gdpval();
    Object.assign(data.rows[0].taskResults[0].result, mutation);
    assert.throws(() => readGdpvalKaggle(data), /invalid/);
  }
});
