import assert from 'node:assert/strict';
import { test } from 'node:test';
import original from '../../leaderboards/itbench.ts';
import current from '../../leaderboards/itbench-kaggle-2.ts';

const early = '2026-12-17T23:10:05.740904Z';
const late = '2026-12-18T19:34:04.500711Z';

function task(name: string, path: string, version: number, value: number, stamp: string) {
  const numeric = { value, hasConfidenceInterval: false, hasUnevenConfidenceInterval: false, hasStandardDeviation: false };
  return {
    benchmarkTaskName: name, benchmarkTaskSlug: path && '/benchmarks/tasks/benchmarkler/' + path,
    taskVersion: version, taskVersionNullable: version, hasTaskVersion: true,
    displayType: 'rawPercentages', resultType: 'task', sortRole: path ? 'unspecified' : 'primary', sortOrder: 'descending',
    result: {
      resultCase: 'numericResult', numericResult: numeric, numericResultNullable: { ...numeric }, hasNumericResult: true,
      hasBooleanResult: false, hasEvaluationDate: true, evaluationDate: stamp,
    },
  };
}

function source(edition: 1 | 2) {
  const version = edition === 1 ? 8 : 10;
  const tasks = [
    task(edition === 1 ? 'Average Score' : '(Overall)', '', edition, 36.458333333333336, late),
    task('SRE Score', 'itbench-sre-main', version, 6.25, early),
    task('FinOps Score', 'itbench-finops-main-1', version, 66.66666666666667, late),
  ];
  return { rows: Array.from({ length: edition === 1 ? 13 : 20 }, (_, i) => ({
    modelVersionName: 'Model ' + i, modelVersionSlug: 'model-' + i, candidateClass: 'modelVersion',
    modelVersionConfigName: '', modelVersionConfigSlug: '', hasModelVersionConfigName: false, hasModelVersionConfigSlug: false,
    taskResults: structuredClone(tasks),
  })) };
}

for (const edition of [1, 2] as const) {
  const board = edition === 1 ? original : current;
  test(board.benchmark + ' pins the edition, identifies reordered domains and uses the overall run date', async t => {
    const data = source(edition);
    data.rows[0].taskResults.reverse();
    data.rows[1].taskResults[1].result.evaluationDate = late;
    data.rows[1].taskResults[2].result.evaluationDate = early;
    t.mock.method(globalThis, 'fetch', async (url: string) => {
      assert.equal(url, 'https://www.kaggle.com/api/v1/benchmarks/ibm-research/itbench/versions/' + edition + '/leaderboard');
      return Response.json(data);
    });
    const rows = await board.fetch();
    assert.equal(board.retainDatedRuns, true);
    assert.equal(rows.length, data.rows.length);
    for (const row of rows) {
      assert.equal(row.score, 36.458333333333336);
      assert.equal(row.date, '2026-12-18');
      assert.equal(row.preserveSourceNumbers, edition === 2 ? true : undefined);
      assert.deepEqual(row.metrics, { sre: 6.25, finops: 66.66666666666667 });
    }
  });

  test(board.benchmark + ' rejects changed tasks, missing grades, mixed identities and invalid timestamps', async t => {
    let data = source(edition);
    t.mock.method(globalThis, 'fetch', async () => Response.json(data));
    const bad = async (mutate: (row: typeof data.rows[number], cells: typeof data.rows[number]['taskResults']) => void) => {
      data = source(edition);
      mutate(data.rows[0], data.rows[0].taskResults);
      await assert.rejects(board.fetch(), /Kaggle:/);
    };
    await bad(() => { data = source(edition === 1 ? 2 : 1); });
    await bad(() => { data.rows.pop(); });
    await bad(() => { Object.assign(data, { nextPageToken: 'more' }); });
    await bad(r => { r.modelVersionName = 'model 1'; });
    await bad(r => { r.modelVersionSlug = 'model-1'; });
    await bad(r => { r.modelVersionName = ''; });
    await bad(r => { r.candidateClass = 'agent'; });
    await bad(r => { Object.assign(r, { harnessSlug: 'other' }); });
    await bad(r => { Object.assign(r, { hasModelVersionConfigName: true, hasModelVersionConfigSlug: true,
      modelVersionConfigName: 'high', modelVersionConfigSlug: 'high' }); });
    await bad((_, c) => { c.shift(); });
    await bad((_, c) => { c.push(c[1]); });
    await bad((_, c) => { c[2] = c[1]; });
    await bad((_, c) => { c[0].benchmarkTaskName = 'Other'; });
    await bad((_, c) => { c[1].benchmarkTaskSlug += '-new'; });
    await bad((_, c) => { c[1].taskVersionNullable++; });
    await bad((_, c) => { c[2].taskVersion = c[2].taskVersionNullable = 11; });
    await bad((_, c) => { c[2].sortOrder = 'ascending'; });
    await bad((_, c) => { c[2].displayType = 'percentages'; });
    await bad((_, c) => { c[1].result.hasBooleanResult = true; });
    await bad((_, c) => { c[1].result.numericResult.value = 0; });
    await bad((_, c) => { c[1].result.numericResult.value = c[1].result.numericResultNullable.value = 101; });
    await bad((_, c) => { c[0].result.numericResult.value = c[0].result.numericResultNullable.value = 35; });
    await bad((_, c) => { c[0].result.resultCase = 'none'; });
    await bad((_, c) => { c[0].result.evaluationDate = '2026-12-18T19:34:04.500710Z'; });
    await bad((_, c) => { c[1].result.evaluationDate = '2026-12-19T00:00:00Z'; });
    await bad((_, c) => { c[1].result.evaluationDate = '2026-02-31T00:00:00Z'; });
    await bad((_, c) => { c[0].result.evaluationDate = late.slice(0, -1); });
    await bad((_, c) => { Object.assign(c[2].result, { customAdditionalResults: [{}] }); });
  });
}
