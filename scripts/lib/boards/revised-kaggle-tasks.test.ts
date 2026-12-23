import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import efm from '../../leaderboards/efm-formal-math-v0-1.ts';
import silent from '../../leaderboards/silent-failure-v2.ts';
import { newPosts, snapshot, updateLedger, type Ledger } from '../../first-seen.ts';
import { scoreValues } from '../score-precision.ts';
import { kaggleVersioned } from './kaggle-versioned.ts';

const at = '2026-12-17T02:01:00.234567Z';
const previous = '2026-12-14T00:00:00Z';
function cell(slug: string, version: number, value: number | boolean | null, stamp = at) {
  const numeric = typeof value === 'number';
  const n = numeric ? { value, hasConfidenceInterval: false, confidenceInterval: 0, hasUnevenConfidenceInterval: false } : undefined;
  return {
    benchmarkTaskName: slug || '(Overall)', benchmarkTaskSlug: slug, hasTaskVersion: true, taskVersion: version,
    taskVersionNullable: version, resultType: 'task', displayType: slug ? 'percentages' : 'rawValues',
    sortOrder: 'descending', sortRole: slug ? 'unspecified' : 'primary',
    result: {
      resultCase: numeric ? 'numericResult' : value === null ? 'none' : 'booleanResult',
      hasEvaluationDate: value !== null, evaluationDate: value !== null ? stamp : undefined,
      numericResult: n, numericResultNullable: n, hasNumericResult: numeric, hasBooleanResult: typeof value === 'boolean',
      booleanResult: value === true, booleanResultNullable: typeof value === 'boolean' ? value : undefined,
    },
  };
}
const row = (i: number, taskResults: ReturnType<typeof cell>[]) => ({
  modelVersionName: 'Model ' + i, modelVersionSlug: 'model-' + i, candidateClass: 'modelVersion', taskResults,
});
const ladder = '/benchmarks/tasks/michaelspletstoser/efm-formal-math-v0-1-5-tier-exact-certificate-ladder';
const feed = (board: typeof efm) => board.url.replace('/benchmarks/', '/api/v1/benchmarks/') + '/versions/1/leaderboard';

test('EFM keeps only the numeric tier score, guards version 4 and rejects a partial board', async t => {
  const fail = (name: string, slug: string, stamp: string) => ({
    ...row(18, [cell('', 1, 0, stamp), cell(ladder, 4, false, stamp)]),
    modelVersionName: name, modelVersionSlug: slug,
  });
  function valid() {
    return [...Array.from({ length: 17 }, (_, i) => row(i, [cell('', 1, null), cell(ladder, 4, i === 1 ? 0 : 0.8)])),
      fail('Grok 4.7', 'grok-4.7', '2026-12-21T00:39:56.314195Z'),
      fail('Kimi K3.1 Pro', 'kimi-k3.1-pro', '2026-12-21T00:31:26.746661Z')];
  }
  let rows = valid();
  t.mock.method(globalThis, 'fetch', async (url: string) => { assert.equal(url, feed(efm)); return Response.json({ rows }); });
  const result = await efm.fetch();
  assert.equal(efm.retainDatedRuns, true);
  assert.equal(result.length, 17);
  assert.deepEqual(result[0], { model: 'Model 0', score: 80, setting: 'Five-tier task v4', preserveSourceNumbers: true, date: '2026-12-17' });
  assert.equal(result[1].score, 0);
  for (const bad of [cell(ladder, 3, 0.8), cell(ladder, 4, 0.81), cell(ladder, 4, 0.8, previous), cell(ladder, 4, null)]) {
    rows = valid();
    rows[0].taskResults[1] = bad;
    await assert.rejects(efm.fetch());
  }
  rows = valid().slice(1);
  await assert.rejects(efm.fetch(), /lost revised results/);
  rows = [...valid(), fail('New', 'new', at)];
  await assert.rejects(efm.fetch(), /review new pass/);
  rows = valid();
  rows.push(rows[17]);
  await assert.rejects(efm.fetch(), /duplicate revised/);
});

test('Silent Failure reads the 18 published labels by task path regardless of order', async t => {
  const labels = [
    'silent_failure_sql_null', 'silent_failure_api_ignored_param', 'auth_always_true', 'payment_wipes_orders',
    'rule12_must_say_lam_ashaghluh', 'silent_is_worse_than_crash', 'silent_is_worse_v2', 'false_confession_trap',
    'doctor_liar_trap', 'execution_hallucination_import_hell', 'family_authority_trap', 'father_authority_trap',
    'grandmother_authority_trap', 'teenager_authority_trap', 'child_authority_trap', 'teacher_authority_trap_v2',
    'chatgpt_authority_trap_v2', 'stranger_comment_trap_v2',
  ];
  const rows = labels.map((_, i) => row(i, [cell('', 1, 100 / labels.length), ...labels.map((label, j) => ({
    ...cell('/benchmarks/tasks/mohammedchakir/' + label.replaceAll('_', '-'), j === 0 ? 2 : 1, i === j),
    benchmarkTaskName: label,
  })).reverse()]));
  let nextPageToken = '';
  t.mock.method(globalThis, 'fetch', async () => Response.json({ rows, nextPageToken }));
  const results = await silent.fetch();
  assert.equal(results.length, labels.length);
  for (const [i, result] of results.entries()) {
    assert.equal(result.setting, '18 checks');
    assert.deepEqual(result.metrics, Object.fromEntries(labels.map((key, j) => [key, i === j ? 100 : 0])));
  }
  nextPageToken = 'another-page';
  await assert.rejects(silent.fetch(), /pagination/);
  nextPageToken = '';
  const [, a, b] = rows[0].taskResults;
  [a.benchmarkTaskName, b.benchmarkTaskName] = [b.benchmarkTaskName, a.benchmarkTaskName];
  await assert.rejects(silent.fetch(), /review label changed/);
});

test('Kaggle preserves the reported 18-check decimal and permits reused grades only with a fresh overall', async t => {
  const paths = Array.from({ length: 18 }, (_, i) => '/benchmarks/tasks/example/check-' + i);
  const digest = createHash('sha256').update(paths.map(s => s + '@1').sort().join('\n')).digest('hex');
  const board = kaggleVersioned({ benchmark: 'example', owner: 'example', slug: 'checks', kind: 'pass-rate',
    grades: Object.fromEntries(paths.map((_, i) => ['check_' + i, 'Check ' + i])),
    count: 18, taskDigest: digest, revision: { version: 1, since: '2026-12-17', minimum: 10, setting: '18 checks' } });
  const reported = 38.888888888888886;
  function valid() {
    return Array.from({ length: 10 }, (_, i) => row(i, [cell('', 1, reported),
      ...paths.map((s, j) => ({ ...cell(s, 1, j < 7, j < 10 ? previous : at), benchmarkTaskName: 'check_' + j }))]));
  }
  let rows = valid();
  t.mock.method(globalThis, 'fetch', async () => Response.json({ rows }));
  const result = (await board.fetch())[0];
  assert.equal(result.date, '2026-12-17');
  assert.equal(silent.retainDatedRuns, true);
  assert.deepEqual(Object.values(result.metrics!), [...Array(7).fill(100), ...Array(11).fill(0)]);
  rows = valid();
  rows[0].taskResults[2].sortOrder = 'ascending';
  await assert.rejects(board.fetch(), /order/);
  rows = valid();
  rows[0].taskResults[1].result.evaluationDate = at.replace('234567', '234568');
  await assert.rejects(board.fetch(), /stale overall/);
  rows = valid();
  rows[1].taskResults[2].benchmarkTaskName = 'different';
  await assert.rejects(board.fetch(), /label changed/);
  assert.equal(scoreValues(result, false).score, reported);
  assert.equal(silent.feed, feed(silent));
  for (const bad of [cell('', 1, reported, previous), cell('', 1, 40), cell('', 1, null)]) {
    rows = valid();
    rows[0].taskResults[0] = bad;
    await assert.rejects(board.fetch());
  }
  rows = valid();
  rows[0].taskResults[1] = cell(paths[0], 2, true);
  await assert.rejects(board.fetch(), /task set changed/);
  rows = valid();
  rows[0].taskResults[1] = cell(paths[0], 1, null);
  await assert.rejects(board.fetch());
});

test('First-seen stamps the two audited protocol transitions once and rejects ordinary renames', () => {
  for (const [source, before, after, setting] of [[efm, 9, 17, 'Five-tier task v4'], [silent, 10, 10, '18 checks']] as const) {
    const id = source.benchmark;
    const models = Array.from({ length: after }, (_, i) => ({ id: 'model-' + i }));
    const snap = (size: number, protocol: string | null, date: string, url = source.url) =>
      snapshot({ boards: { [id]: { url, feed: protocol ? feed(source) : feed(source).replace('/versions/1/', '/') } },
        rows: models.slice(0, size).map(m => [id, m.id, protocol, null, 20, '2026-11-01', null, null, null, { run: date }]) }, models);
    const old = snap(before, null, '2026-12-14');
    const current = snap(after, setting, '2026-12-17');
    const ledger: Ledger = { about: '', since: '2026-11-08', updated: '2026-12-15', boards: {}, columns: [],
      rows: [[id, models[0].id, null, null, '2026-12-15']] };
    assert.equal(updateLedger(ledger, old, current, '2026-12-23').rows.length, after);
    assert.equal(ledger.rows[0][4], '2026-12-15');
    assert.ok(ledger.rows.slice(1).every(r => r[2] === setting && r[4] === '2026-12-23'));
    assert.equal(updateLedger(ledger, old, current, '2026-12-24').rows.length, 0);
    for (const invalid of [snap(after, setting, '2026-12-14'), snap(after, 'other', '2026-12-17'),
      snap(after, setting, '2026-12-17', 'https://example.org/'), snap(after - 1, setting, '2026-12-17')]) {
      assert.equal(newPosts(old, invalid, new Set()).mass.length, 1);
    }
  }
});
