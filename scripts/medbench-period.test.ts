import test from 'node:test';
import { snapshot, updateLedger, type Ledger } from './first-seen.ts';
import assert from 'node:assert/strict';
import { billions } from './lib/boards/medbench-period.ts';
import first from './leaderboards/medbench-opencompass.ts';
import fifth from './leaderboards/medbench-opencompass-v5-llm.ts';
import sixth from './leaderboards/medbench-opencompass-v6-llm.ts';

test('MedBench parameter units preserve billions without accepting a new scale', () => {
  assert.deepEqual(['1.6T', '1000B', 27, '1.8B', 'N/A'].map(billions), [1600, 1000, 27, 1.8, undefined]);
  for (const value of [null, '', '0', '2M', 'NaN', '1.23456T', '1 B']) assert.throws(() => billions(value));
});

test('MedBench pins the published track and separates the CCR paper', () => {
  assert.match(first.feed, /list\/v1 \(periodId=1, evaluationType=2, genre=1\)$/);
  assert.match(fifth.feed, /list\/v5 \(periodId=7, evaluationType=1, genre=1\)$/);
  assert.equal(first.benchmark, 'medbench-opencompass');
  assert.equal(fifth.benchmark, 'medbench-opencompass-v5-llm');
  assert.equal(Object.keys(first.parts!).length, 25);
  assert.equal(Object.keys(fifth.parts!).length, 41);
  for (const b of [first, fifth]) {
    assert.equal(b.aliasesOnly, true);
    assert.equal(b.retainDatedRuns, true);
    assert.equal(b.aliases?.['医大模型2.0'], undefined);
    assert.equal(b.aliases?.GPT4, undefined);
  }
});

test('MedBench checks the ID, track, scoring rule and complete public roster', async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const scores = Object.fromEntries(['overallScore', ...Object.keys(fifth.parts!).map(k => k.endsWith('Dim') ? k : k + 'Dim')].map(k => [k, '54.0']));
  scores.overallScore = '57.2';
  const items = Array.from({ length: 42 }, (_, i) => ({
    rank: i + 1, genre: 1, isPublic: 1, status: 5, modelName: 'entry ' + i, parametersScale: '14B',
    evaluationAt: '2026-12-05 11:00:00', releasedAt: '2026-09-06 00:00:00', scores, sourceType: 2,
  }));
  const period = { version: 'v5', periodId: 7, evaluationType: [{ value: 1, label: 'Leaderboard' }],
    explain: "arithmetic mean of a model's scores across the 5 capability dimensions" };
  const pageData = { page: 1, count: 42, pageSize: 100 };
  globalThis.fetch = async (url, opts) => {
    if (String(url).endsWith('/period/list?genre=1')) return Response.json({ code: 0, data: { list: [{ version: 'v6', periodId: 11 }, period] } });
    assert.equal(String(url).endsWith('/list/v5'), true);
    assert.equal(opts?.method, 'POST');
    const q = JSON.parse(String(opts?.body));
    assert.deepEqual([q.periodId, q.genre, q.evaluationType], [7, 1, 1]);
    return Response.json({ code: 0, data: { list: items, pageData } });
  };
  const rows = await fifth.fetch();
  assert.equal(rows.length, 42);
  assert.equal(rows[0].score, 57.2);
  assert.equal(rows[0].params, 14);
  assert.equal(rows[0].metrics!.medKnowledge, 54);
  period.periodId = 11;
  await assert.rejects(fifth.fetch(), /period/);
  period.periodId = 7;
  period.evaluationType[0].value = 2;
  await assert.rejects(fifth.fetch(), /leaderboard/);
  period.evaluationType[0].value = 1;
  const rule = period.explain;
  period.explain = 'Changed';
  await assert.rejects(fifth.fetch(), /scoring rule/);
  period.explain = rule;
  items[0].isPublic = 0;
  await assert.rejects(fifth.fetch(), /public roster/);
  items[0].isPublic = 1;
  items.pop();
  pageData.count--;
  await assert.rejects(fifth.fetch(), /coverage/);
});

test('MedBench v6 keeps the self-test track and run totals separate', async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const period = { version: 'v6', periodId: 11, explain: "arithmetic mean of a model's scores across the 5 capability dimensions",
    evaluationType: [{ value: 1, label: 'Leaderboard' }, { value: 2, label: 'Self-test Leaderboard' }] };
  const sample = (day: number, top: number) => Array.from({ length: 8 }, (_, i) => ({
    modelName: 'Entry ' + i, status: 5, genre: 1, isPublic: 1, sourceType: 2, parametersScale: 'N/A',
    evaluationAt: '2026-12-' + day + ' 11:00:00', releasedAt: '2026-09-06 00:00:00', completionTokens: day + 'k',
    illusionScore: { medHcDim: '-3.21' },
    scores: { overallScore: top - i, ...Object.fromEntries(Object.keys(sixth.parts!).map(k => [k.endsWith('Dim') ? k : k + 'Dim', '11.2'])) },
  }));
  const main = sample(17, 78.5), self = sample(16, 76.2);
  globalThis.fetch = async (url, opts) => {
    if (String(url).endsWith('/period/list?genre=1')) return Response.json({ code: 0, data: { list: [period] } });
    assert.ok(String(url).endsWith('/list/v6'));
    const q = JSON.parse(String(opts?.body));
    assert.deepEqual([q.periodId, q.genre], [11, 1]);
    const list = q.evaluationType === 1 ? main : self;
    return Response.json({ code: 0, data: { list, pageData: { page: 1, count: list.length, pageSize: 100 } } });
  };
  const read = () => sixth.fetchWithTables!(() => undefined, '2026-12-23');
  const { rows, tables } = await read();
  const [table] = tables[sixth.benchmark];
  assert.equal(rows[0].score, 78.5);
  assert.equal(rows[0].metrics!.completionThousands, 17);
  assert.equal(rows[0].tokens, undefined);
  assert.equal(table.rows[0].values[0], 76.2);
  assert.equal(table.rows[0].values.at(-1), 16);
  assert.equal(table.columns.at(-1)?.better, null);
  assert.equal(table.rows[0].model, undefined);
  const [, rankedDetails, selfDetails] = tables[sixth.benchmark];
  for (const details of [rankedDetails, selfDetails]) {
    assert.equal(details.columns.length, 29);
    assert.equal(details.columns[0].kind, 'stat');
    assert.equal(details.rows[0].values[0], -3.21);
    assert.equal(details.rows[0].values[1], null);
  }
  main[0].modelName = 'Claude Fable 5.2';
  await assert.rejects(read(), /model release changed/);
  main[0].modelName = 'Entry 0';
  main[0].completionTokens = '17M';
  await assert.rejects(read(), /token unit/);
  main[0].completionTokens = '17k';
  self[7].scores.overallScore = 90;
  await assert.rejects(read(), /rank/);
  self[7].scores.overallScore = 69.2;
  self[0] = main[0];
  await assert.rejects(read(), /both tracks/);
  self.pop();
  await assert.rejects(read(), /coverage/);
});

test('The v5 migration carries the original observation date only for the same public run', () => {
  type Scores = Parameters<typeof snapshot>[0];
  type Row = Scores['rows'][number];
  const id = first.benchmark, v5 = fifth.benchmark;
  const api = 'https://medbench.opencompass.org.cn/api/v1/base/evaluation/';
  const legacy = { url: first.url, feed: api + 'period/list?genre=1 -> ' + api + 'list/<version>' };
  const day = '2026-12-10';
  const dimensions = { medKnowledge: 10, medLangGen: 20, medComplexInfer: 30, medSee: 40, medSafetyEthics: 50 };
  const old: Row = [id, 'example', null, null, 30, day, null, null, dimensions, { open: true, params: 8 }];
  const next: Row = [v5, 'example', null, null, 30, day, null, null, { ...dimensions, medExamDim: 22 },
    { open: true, params: 8, run: day, reportedRelease: '2026-12-01' }];
  const previous = snapshot({ boards: { [id]: legacy }, rows: [], others: [old] }, []);
  const attempt = (row: Row) => {
    const ledger: Ledger = { about: '', since: '2026-11-01', updated: day, boards: {}, columns: [],
      rows: [[id, '~example', null, null, '2026-12-12']] };
    const changed = snapshot({ boards: { [id]: first, [v5]: fifth }, rows: [], others: [row] }, []);
    const seen = updateLedger(ledger, previous, changed, '2026-12-23');
    assert.deepEqual(seen.rows, []);
    return ledger.rows[1];
  };
  assert.deepEqual(attempt(next), [v5, '~example', null, null, '2026-12-12']);
  assert.equal(attempt(next.with(4, 31) as Row), undefined);
  assert.equal(attempt(next.with(8, { ...dimensions, medKnowledge: 11 }) as Row), undefined);
  assert.equal(attempt(next.with(1, 'another model') as Row), undefined);
});
