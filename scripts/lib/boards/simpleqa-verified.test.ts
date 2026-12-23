import assert from 'node:assert/strict';
import { test } from 'node:test';
import board, { simpleqaVerifiedRows } from '../../leaderboards/simpleqa-verified.ts';
import { checkRetainedRuns } from '../board-identities.ts';

function source() {
  const value = 0.7910685805422648, ci = 0.025318444196067547;
  const numeric = {
    value, hasConfidenceInterval: true, confidenceInterval: ci, confidenceIntervalNullable: ci,
    hasUnevenConfidenceInterval: false, standardDeviation: 0, hasStandardDeviation: false,
  };
  return { rows: Array.from({ length: 48 }, (_, i) => ({
    candidateClass: 'modelVersion', modelVersionName: 'Model ' + i, modelVersionSlug: 'model-' + i,
    modelVersionConfigName: '', modelVersionConfigSlug: '', hasModelVersionConfigName: false, hasModelVersionConfigSlug: false,
    agentName: '', harnessSlug: '', taskResults: [{
      benchmarkTaskName: 'SimpleQA Verified', benchmarkTaskSlug: '/benchmarks/tasks/benchmarkler/simpleqa-verified-task',
      taskVersion: 9, hasTaskVersion: true, taskVersionNullable: 9,
      displayType: 'percentages', resultType: 'task', sortRole: 'primary', sortOrder: 'descending',
      result: {
        resultCase: 'numericResult', hasNumericResult: true, numericResult: { ...numeric }, numericResultNullable: { ...numeric },
        hasEvaluationDate: true, evaluationDate: '2026-12-22T20:20:53.931528Z', hasBooleanResult: false, booleanResult: false,
        hasNumericResultPrivate: false, hasNumericResultPublic: false, customAdditionalResults: [] as unknown[],
      },
    }],
  })) };
}

test('SimpleQA Verified keeps the version, run day and unrounded percentage endpoints', async t => {
  const data = source();
  Object.assign(data.rows[1], { modelVersionName: 'GPT-3.5 Turbo', modelVersionSlug: 'gpt-3.5-turbo-1106' });
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, board.feed);
    return new Response(JSON.stringify(data));
  });
  const rows = await board.fetch();
  assert.equal(rows.length, 48);
  assert.equal(rows[1].model, 'GPT-3.5 Turbo');
  assert.equal(board.aliases?.[rows[1].model], 'gpt-3-5-turbo-nov-2023');
  const { value, confidenceInterval } = data.rows[0].taskResults[0].result.numericResult;
  const low = (value - confidenceInterval) * 100, high = (value + confidenceInterval) * 100;
  assert.deepEqual(rows[0], {
    model: 'Model 0', date: '2026-12-22', score: value * 100, low, high, preserveSourceNumbers: true,
    metrics: { ciLow: low, ciHigh: high, taskVersion: 9 },
  });
  assert.equal(board.retainDatedRuns, true);
  const stored = rows.map(r => [board.benchmark, r.model, null, null, r.score, null, null, null, r.metrics, { run: r.date }] as const);
  assert.throws(() => checkRetainedRuns({ rows: stored }, { rows: stored.slice(1) }, '2026-12-23'), /lost a participant/);
});

test('SimpleQA Verified rejects partial pages and ambiguous participants', () => {
  const corrupt = (edit: (row: ReturnType<typeof source>['rows'][number], data: ReturnType<typeof source>) => void) => {
    const data = source();
    edit(data.rows[0], data);
    assert.throws(() => simpleqaVerifiedRows(data), /Kaggle:/);
  };
  corrupt((_, d) => d.rows.pop());
  corrupt((_, d) => Object.assign(d, { nextPageToken: 'page-2' }));
  corrupt((r, d) => { r.modelVersionName = d.rows[1].modelVersionName; });
  corrupt((r, d) => { r.modelVersionSlug = d.rows[1].modelVersionSlug; });
  corrupt(r => { r.modelVersionName = 'GPT-3.5 Turbo'; });
  corrupt(r => { r.candidateClass = 'modelVersionConfig'; });
  corrupt(r => { r.modelVersionConfigName = 'High'; });
  corrupt(r => { r.agentName = 'Agent'; });
  corrupt(r => { r.harnessSlug = 'harness'; });
  corrupt(r => Object.assign(r, { reasoningEffort: 'medium' }));
});

test('SimpleQA Verified rejects changes to the task, scale, intervals and run dates', () => {
  const corrupt = (edit: (task: ReturnType<typeof source>['rows'][number]['taskResults'][number]) => void) => {
    const data = source();
    edit(data.rows[0].taskResults[0]);
    assert.throws(() => simpleqaVerifiedRows(data), /Kaggle:/);
  };
  const duplicate = source();
  duplicate.rows[0].taskResults.push(duplicate.rows[0].taskResults[0]);
  assert.throws(() => simpleqaVerifiedRows(duplicate), /task set/);
  for (const change of [
    { benchmarkTaskName: 'SimpleQA' }, { benchmarkTaskSlug: '/benchmarks/tasks/other/simpleqa-verified-task' },
    { taskVersion: 10, taskVersionNullable: 10 }, { taskVersionNullable: 8 }, { displayType: 'rawValues' },
    { resultType: 'overall' }, { sortRole: 'secondary' }, { sortOrder: 'ascending' },
  ]) corrupt(task => Object.assign(task, change));
  for (const change of [
    { resultCase: 'none' }, { hasBooleanResult: true }, { hasNumericResultPrivate: true },
    { numericResultPublic: {} }, { customAdditionalResults: [{}] }, { hasTaskVersionId: true },
  ]) corrupt(task => Object.assign(task.result, change));
  for (const date of ['2026-12-21', '2026-12-32', '2999-01-01']) {
    corrupt(task => { task.result.evaluationDate = date + 'T02:00:00Z'; });
  }
  corrupt(task => { task.result.evaluationDate = '2026-12-22T10:00:00'; });
  corrupt(task => { task.result.numericResultNullable.value += 1e-10; });
  for (const change of [
    { value: 57 }, { value: NaN }, { confidenceIntervalNullable: 0.03 },
    { confidenceInterval: -1, confidenceIntervalNullable: -1 }, { hasUnevenConfidenceInterval: true },
    { hasStandardDeviation: true }, { hasConfidenceInterval: false },
  ]) corrupt(({ result }) => {
    Object.assign(result.numericResult, change);
    Object.assign(result.numericResultNullable, change);
  });
});
