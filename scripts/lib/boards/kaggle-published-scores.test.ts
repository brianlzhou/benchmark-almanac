import assert from 'node:assert/strict';
import { test } from 'node:test';
import botbowl from '../../leaderboards/botbowl-bench.ts';
import claimflip from '../../leaderboards/claimflip.ts';
import doublets from '../../leaderboards/doublets-word-ladders.ts';

const day = '2026-12-23T16:35:00.100001Z';
function cell(owner: string, slug: string, name: string, version: number, value: number, ci?: number) {
  const n = { value, hasConfidenceInterval: ci !== undefined, confidenceInterval: ci, hasUnevenConfidenceInterval: false };
  return {
    benchmarkTaskName: name, benchmarkTaskSlug: slug && '/benchmarks/tasks/' + owner + '/' + slug,
    taskVersion: version, hasTaskVersion: true, taskVersionNullable: version,
    resultType: 'task', displayType: slug ? 'percentages' : 'rawValues',
    sortRole: slug ? 'unspecified' : 'primary', sortOrder: 'descending',
    result: {
      resultCase: 'numericResult', hasNumericResult: true, hasBooleanResult: false, booleanResult: false,
      hasEvaluationDate: true, evaluationDate: day, numericResult: n, numericResultNullable: { ...n },
    },
  };
}
function overall(score: number) {
  return cell('', '', '(Overall)', 1, score);
}
function source(cells: ReturnType<typeof cell>[]) {
  return Array.from({ length: 5 }, (_, i) => ({
    candidateClass: 'modelVersion', modelVersionName: 'Model ' + i, modelVersionSlug: 'model-' + i,
    hasModelVersionConfigName: false, hasModelVersionConfigSlug: false, modelVersionConfigName: '', modelVersionConfigSlug: '',
    taskResults: structuredClone(cells),
  }));
}

test('ClaimFlip keeps zero, the exact half-width, and an upper bound above one', async t => {
  const single = (n: number, ci: number) => [overall(n), cell('subashjayakumar', 'claimflip', 'claimflip', 1, n, ci)];
  const rows = source(single(0, 0));
  rows[0].taskResults = single(0.975, 0.03749999999999998);
  const data = { rows, nextPageToken: '' };
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const got = await claimflip.fetch();
  assert.deepEqual(got.map(r => r.score), [0.975, 0, 0, 0, 0]);
  assert.equal(got[0].high, 1.0125);
  assert.equal(got[0].metrics?.ci, 0.03749999999999998);
  assert.equal(got[1].metrics?.ci, 0);
  data.nextPageToken = 'incomplete';
  await assert.rejects(() => claimflip.fetch(), /pagination/);
  data.nextPageToken = '';
  rows[1].taskResults = single(1.1, 0.2);
  await assert.rejects(() => claimflip.fetch(), /outside/);
  rows[1].taskResults = single(0, 0);
  assert.deepEqual(await claimflip.fetch(), got);
});

test('BotBowl excludes only the reviewed unrated entries and keeps Elo in rating units', async t => {
  const rows = source([overall(1010), cell('crimsoneer', 'botbowl-bench', 'BotBowl Bench', 1, 1010, 140)]);
  const missing = { ...rows[0], modelVersionName: 'Kimi K3.1 Pro', modelVersionSlug: 'kimi-k3.1-pro',
    taskResults: rows[0].taskResults.map((c, i) => ({ ...c, result: {
      hasNumericResult: false, hasBooleanResult: !!i, booleanResult: false, hasEvaluationDate: !!i,
      ...(i ? { resultCase: 'booleanResult', booleanResultNullable: false, evaluationDate: '2026-12-23T21:07:22.058089Z' }
        : { resultCase: 'none' }),
    } })) };
  t.mock.method(globalThis, 'fetch', async () => Response.json({ rows: [...rows, missing] }));
  const result = await botbowl.fetch();
  assert.equal(result.length, 5);
  assert.deepEqual([result[0].low, result[0].score, result[0].high], [870, 1010, 1150]);
  missing.modelVersionSlug = 'new-version';
  await assert.rejects(() => botbowl.fetch(), /missing overall/);
});

test('Doublets requires all five groups and compares the full evaluation timestamp', async t => {
  const group = (slug: string, label: string, score: number, version = 2) =>
    cell('snaykey', 'doublets-' + slug, 'Doublets: ' + label, version, score);
  const rows = source([overall(0.5),
    group('three-letter-ladders', 'Three-Letter Ladders', 1),
    group('four-letter-ladders', 'Four-Letter Ladders', 0.25),
    group('five-letter-ladders', 'Five-Letter Ladders', 0.5),
    group('lewis-carroll-originals', 'Lewis Carroll Originals', 0),
    group('impossible-pairs', 'Impossible Pairs', 0.75, 4),
  ]);
  rows[0].taskResults.reverse();
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, doublets.feed);
    return Response.json({ rows });
  });
  const result = await doublets.fetchWithTables!(() => undefined, '2026-12-24');
  assert.deepEqual(result.tables[doublets.benchmark][0].rows[0].values, [1, 0.25, 0.5, 0, 0.75]);
  assert.equal(result.rows[0].score, 0.5);
  rows[0].taskResults[0].result.evaluationDate = day.replace('100001', '100002');
  await assert.rejects(() => doublets.fetch(), /stale overall/);
  rows[0].taskResults.shift();
  await assert.rejects(() => doublets.fetch(), /columns/);
});
