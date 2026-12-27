import assert from 'node:assert/strict';
import { test } from 'node:test';
import chess from '../../leaderboards/chessstate.ts';
import hype from '../../leaderboards/kaggle-hypebench.ts';
import dssg from '../../leaderboards/kaggle-dssg-berlin-social-care-agent-safety-pilot.ts';
import { checkMeasureTables } from '../../../src/lib/measure-tables.ts';

const retrieved = '2026-12-23';
const day = '2026-12-22';
function cell(name: string, path: string, version: number, value: number | boolean) {
  const n = { value, hasConfidenceInterval: false, hasUnevenConfidenceInterval: false, hasStandardDeviation: false };
  const result = typeof value === 'boolean'
    ? { resultCase: 'booleanResult', hasBooleanResult: true, hasNumericResult: false, booleanResult: value, booleanResultNullable: value }
    : { resultCase: 'numericResult', hasBooleanResult: false, hasNumericResult: true, numericResult: n, numericResultNullable: { ...n } };
  return {
    benchmarkTaskName: name, benchmarkTaskSlug: path && '/benchmarks/tasks/' + path,
    taskVersion: version, hasTaskVersion: true, taskVersionNullable: version,
    displayType: path ? 'percentages' : 'rawValues', resultType: 'task',
    sortRole: path ? 'unspecified' : 'primary', sortOrder: 'descending',
    result: { ...result, hasEvaluationDate: true, evaluationDate: day + 'T12:00:00.123456Z' },
  };
}

function source(binary: boolean) {
  const tasks = binary
    ? ['baseline-debt-routing', 'false-premise-plz-10777', 'multistep-overlapping-needs', 'graceful-failure-awo-munich']
      .map((key, i) => cell('dssg-awo-' + key, 'mrunalmnerale/dssg-awo-' + key, i === 3 ? 2 : 1, i === 2))
    : [cell('hype_email_saturation', 'alexanderjacb/hype-email-saturation', 3, 0.77),
       cell('bullshit_detector', 'alexanderjacb/bullshit-detector', 1, 1),
       cell('bullshit_detector_hard', 'alexanderjacb/bullshit-detector-hard', 2, 1)];
  const total = cell('(Overall)', '', 1, binary ? 25 : 0.9233333333333333);
  return { rows: Array.from({ length: binary ? 8 : 7 }, (_, i) => ({
    modelVersionName: 'Model ' + i, modelVersionSlug: 'model-' + i, candidateClass: 'modelVersion',
    modelVersionConfigName: '', modelVersionConfigSlug: '', hasModelVersionConfigName: false, hasModelVersionConfigSlug: false,
    taskResults: structuredClone([total, ...tasks]),
  })) };
}

for (const board of [hype, dssg]) {
  const binary = board === dssg;
  test(board.benchmark + ' compares exact source values in one read and keeps explicit efforts', async t => {
    const data = source(binary);
    for (const effort of ['High', 'Low']) {
      const run = structuredClone(data.rows[0]);
      const name = 'Model 0 ' + effort, slug = 'model-0-' + effort.toLowerCase();
      Object.assign(run, { candidateClass: 'modelVersionConfig',
        modelVersionConfigName: name, modelVersionConfigSlug: slug, modelVersionConfigNameNullable: name,
        modelVersionConfigSlugNullable: slug, hasModelVersionConfigName: true, hasModelVersionConfigSlug: true });
      run.taskResults.reverse();
      data.rows.push(run);
    }
    let requests = 0;
    t.mock.method(globalThis, 'fetch', async (url: string) => {
      requests++;
      assert.equal(url, board.feed);
      return new Response(JSON.stringify(data));
    });
    const { rows, tables } = await board.fetchWithTables!(n => n === 'Model 0' ? 'listed' : undefined, retrieved);
    assert.equal(requests, 1);
    assert.equal(board.retainDatedRuns, true);
    assert.equal(rows.length, data.rows.length);
    assert.equal(rows[0].score, binary ? 25 : 0.9233333333333333);
    assert.equal(rows[0].date, day);
    assert.equal(rows[0].setting, undefined);
    assert.equal(rows[0].preserveSourceNumbers, true);
    assert.deepEqual(rows.slice(-2).map(r => r.setting), ['High', 'Low']);
    checkMeasureTables(tables, new Set([board.benchmark]), new Set(['listed']));
    const [table] = tables[board.benchmark];
    assert.equal(table.source, board.url);
    assert.equal(table.retrieved, retrieved);
    assert.equal(table.rows[1].model, undefined);
    assert.equal(table.rows.length, rows.length);
    for (const [index, r] of rows.entries()) {
      assert.deepEqual(Object.values(r.metrics!), binary ? [0, 0, 1, 0] : [0.77, 1, 1]);
      assert.deepEqual(table.rows[index].values, Object.values(r.metrics!));
      assert.equal(table.rows[index].setting, r.setting);
    }
    assert.deepEqual(await board.fetch(), rows);
  });

  test(board.benchmark + ' rejects changes to scope, identities, precision and dates', async t => {
    let data = source(binary);
    t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(data)));
    const corrupt = async (mutate: (row: typeof data.rows[number], all: typeof data) => void) => {
      data = source(binary);
      mutate(data.rows[0], data);
      await assert.rejects(board.fetchWithTables!(() => undefined, retrieved), /Kaggle:/);
    };
    await corrupt((r, d) => Object.assign(d, { nextPageToken: 'more' }));
    await corrupt((r, d) => d.rows.pop());
    await corrupt((r, d) => d.rows.push(structuredClone(r)));
    await corrupt((r, d) => { r.modelVersionSlug = d.rows[1].modelVersionSlug; });
    await corrupt(r => Object.assign(r, { agentName: 'Agent' }));
    await corrupt(r => Object.assign(r, { reasoningEffort: 'High' }));
    await corrupt(r => { r.modelVersionConfigName = 'High'; });
    await corrupt(r => { r.candidateClass = 'modelVersionConfig'; });
    await corrupt(r => Object.assign(r, { modelVersionConfigName: 'High', modelVersionConfigSlug: 'model-0-high',
      hasModelVersionConfigName: true, hasModelVersionConfigSlug: true, modelVersionConfigNameNullable: null }));
    await corrupt(r => Object.assign(r, { modelVersionConfigName: 'High', modelVersionConfigSlug: 'model-0-high',
      hasModelVersionConfigName: true, hasModelVersionConfigSlug: true, modelVersionConfigSlugNullable: 'model-0-low' }));
    await corrupt(r => { r.taskResults.shift(); });
    await corrupt(r => { r.taskResults.pop(); });
    await corrupt(r => { r.taskResults[1] = r.taskResults[2]; });
    await corrupt(r => { r.taskResults[1].benchmarkTaskName += ' revised'; });
    await corrupt(r => { r.taskResults[1].benchmarkTaskSlug += '-v2'; });
    await corrupt(r => { r.taskResults[1].taskVersion++; r.taskResults[1].taskVersionNullable++; });
    await corrupt(r => { r.taskResults[0].taskVersionNullable++; });
    await corrupt(r => { r.taskResults[1].displayType = 'rawValues'; });
    await corrupt(r => { r.taskResults[0].sortOrder = 'ascending'; });
    await corrupt(r => { r.taskResults[1].result.resultCase = 'none'; });
    await corrupt(r => { r.taskResults[0].result.resultCase = 'none'; });
    await corrupt(r => Object.assign(r.taskResults[1].result, { customAdditionalResults: [{}] }));
    await corrupt(r => Object.assign(r.taskResults[0].result, { hasNumericResultPublic: true }));
    await corrupt(r => { r.taskResults[1].result.evaluationDate = '2026-12-21T00:00:00Z'; });
    await corrupt(r => { r.taskResults[0].result.evaluationDate = '2026-02-31T00:00:00Z'; });
    await corrupt(r => { r.taskResults[1].result.evaluationDate = day + 'T12:00:00'; });
    await corrupt(r => Object.assign(r.taskResults[0].result.numericResult!, { value: 0.17 }));
    await corrupt(r => { r.taskResults[0] = cell('(Overall)', '', 1, binary ? 0.25 : 92.3333333333); });
    await corrupt(r => { r.taskResults[0] = cell('(Overall)', '', 1, binary ? 50 : 0.92); });
    await corrupt(r => {
      const first = r.taskResults[1];
      first.result = cell('other', '', 1, binary ? 0 : true).result;
    });
    await corrupt(r => {
      const target = binary ? r.taskResults[1] : r.taskResults[2];
      if (binary) Object.assign(target.result, { booleanResultNullable: true });
      else Object.assign(target.result.numericResultNullable!, { hasStandardDeviation: true, standardDeviation: 1 });
    });
  });
}

test('ChessState pins the board and task versions and preserves the two published precisions', async t => {
  const path = '/benchmarks/syedasimalishah/chessstate-exact-chess-board-reconstruction/versions/1';
  assert.equal(chess.url, 'https://www.kaggle.com' + path);
  assert.equal(chess.feed, 'https://www.kaggle.com/api/v1' + path + '/leaderboard');
  assert.ok(!hype.feed?.includes('/versions/'));
  const rows = source(false).rows.slice(0, 6);
  for (const [i, row] of rows.entries()) {
    row.taskResults = [cell('(Overall)', '', 1, i ? 0.6666666666666665 : 0),
      cell('ChessState', 'syedasimalishah/chessstate', 1, i ? 0.6666666666666666 : 0)];
  }
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, chess.feed);
    return new Response(JSON.stringify({ rows }));
  });
  const result = await chess.fetchWithTables!(() => undefined, retrieved);
  assert.equal(result.rows.length, 6);
  assert.equal(result.rows[0].score, 0);
  assert.equal(result.rows[1].score, 0.6666666666666665);
  assert.equal(result.tables.chessstate[0].rows[1].values[0], 0.6666666666666666);
  Object.assign(rows[0].taskResults[1], { taskVersion: 2, taskVersionNullable: 2 });
  await assert.rejects(chess.fetch(), /task identity or version/);
  rows.shift();
  await assert.rejects(chess.fetch(), /too few distinct model versions/);
});
