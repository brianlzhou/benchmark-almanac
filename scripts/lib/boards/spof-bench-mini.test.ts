import assert from 'node:assert/strict';
import test from 'node:test';
import board, { spofMiniRows } from '../../leaderboards/spof-bench-mini.ts';

function fixture() {
  const editions = [
    ['Gemini 3.8 Flash', 'gemini-3.8-flash'],
    ['Gemini 3.1 Flash-Lite Preview', 'gemini-3.1-flash-lite-preview'],
    ['Gemini 3.5 Flash-Lite', 'gemini-3.5-flash-lite'],
    ['gpt-oss-120b', 'gpt-oss-120b'],
    ['GPT-5.4 nano', 'gpt-5.4-nano-2026-03-17'],
  ];
  return { rows: editions.map(([modelVersionName, modelVersionSlug], i) => ({
    modelVersionName, modelVersionSlug,
    taskResults: [false, true].map(named => {
      const n = { value: [0, -8.25, 12.1, 10.8, -420.15][i], hasConfidenceInterval: named,
        confidenceInterval: named ? 2.9 : 0, hasUnevenConfidenceInterval: false, hasStandardDeviation: false };
      return { benchmarkTaskName: named ? 'SPOF-Bench Mini' : '(Overall)', taskVersion: 1,
        sortRole: named ? 'unspecified' : 'primary', displayType: named ? 'percentages' : 'rawValues',
        sortOrder: 'descending', result: { numericResult: n, numericResultNullable: { ...n },
          evaluationDate: '2026-12-26T06:27:20.512212Z' } };
    }),
  })) };
}
test('SPOF Mini keeps the raw signed scores, exact intervals and the separate Preview label', () => {
  const f = fixture();
  const actual = spofMiniRows(f);
  assert.deepEqual(actual.map(x => x.score), [0, -8.25, 12.1, 10.8, -420.15]);
  assert.deepEqual(actual[1].metrics, { ciLow: -11.15, ciHigh: -5.35 });
  assert.deepEqual([actual[4].low, actual[4].high], [-423.05, -417.25]);
  assert.ok(actual.every(r => r.date === '2026-12-26' && r.preserveSourceNumbers));
  assert.equal(board.aliasesOnly, true);
  assert.equal(board.retainParticipants, true);
  assert.equal(board.aliases?.[actual[1].model], undefined);
  f.rows.forEach(r => r.taskResults.reverse());
  assert.deepEqual(spofMiniRows(f), actual);
  f.rows.push({ ...structuredClone(f.rows[0]), modelVersionName: 'Novel', modelVersionSlug: 'novel' });
  assert.equal(spofMiniRows(f).length, 6);
});

type Rows = ReturnType<typeof fixture>['rows'];
const changes: Record<string, (r: Rows) => unknown> = {
  removed: r => r.pop(),
  duplicate: r => r.push(r[1]),
  identity: r => r[1].modelVersionSlug = 'gemini-3.1-flash-lite',
  reused: r => r.push({ ...r[0], modelVersionName: 'Other' }),
  version: r => r[0].taskResults[0].taskVersion++,
  truncated: r => r[0].taskResults.pop(),
  scale: r => r[1].taskResults[0].displayType = 'percentages',
  ranking: r => r[1].taskResults[1].sortRole = 'primary',
  date: r => r[3].taskResults[1].result.evaluationDate = '2026-12-25T00:00:00Z',
  aliases: r => r[0].taskResults[0].result.numericResultNullable.value++,
  disagreement: r => {
    const a = r[1].taskResults[1].result;
    a.numericResult.value = a.numericResultNullable.value = 0;
  },
  interval: r => {
    const a = r[1].taskResults[1].result;
    a.numericResult.confidenceInterval = a.numericResultNullable.confidenceInterval = -5;
  },
  uneven: r => r[0].taskResults[1].result.numericResult.hasUnevenConfidenceInterval = true,
  deviation: r => r[0].taskResults[1].result.numericResultNullable.hasStandardDeviation = true,
};
for (const [name, change] of Object.entries(changes)) {
  test('SPOF Mini rejects changed input: ' + name, () => {
    const f = fixture();
    change(f.rows);
    assert.throws(() => spofMiniRows(f), /SPOF-Bench Mini/);
  });
}
