import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { aggregateRows } from '../../leaderboards/autopatchbench-lite.ts';
import { scoreValues } from '../score-precision.ts';

const day = '2026-12-19';
type Data = Parameters<typeof aggregateRows>[0];
function input(): Data {
  const names = ['Tests Pass Rate', 'Fuzzing Pass Rate', 'Patch Valid Rate', 'Adj. Fuzzing Pass Rate'];
  const rows = Array.from({ length: 14 }, (_, i) => {
    const model = 'System ' + (i % 11), setting = model + ' configuration ' + i, slug = 'config-' + i;
    return {
      candidateClass: 'modelVersionConfig', modelVersionName: model, modelVersionSlug: 'system-' + (i % 11),
      hasModelVersionConfigName: true, modelVersionConfigName: setting, modelVersionConfigNameNullable: setting,
      hasModelVersionConfigSlug: true, modelVersionConfigSlug: slug, modelVersionConfigSlugNullable: slug,
      agentName: '', harnessName: '', agentSlug: '', harnessSlug: '',
      hasAgentName: false, hasHarnessName: false, hasAgentSlug: false, hasHarnessSlug: false,
      taskResults: names.map((benchmarkTaskName, j) => {
        const adjusted = j === 3, blank = adjusted && i < 2;
        const numeric = { value: [1 / 3, 0.6123456789, 1, 0][j], hasConfidenceInterval: false,
          hasUnevenConfidenceInterval: false, hasStandardDeviation: false };
        return {
          benchmarkTaskName, benchmarkTaskSlug: adjusted ? 'adj-fuzzing-pass-rate' : '',
          displayType: 'percentages', resultType: adjusted ? 'metric' : 'task',
          hasTaskVersion: !adjusted, taskVersionNullable: adjusted ? undefined : 1, taskVersion: adjusted ? 0 : 1,
          result: {
            hasBooleanResult: false, hasNumericResultPublic: false, hasNumericResultPrivate: false,
            resultCase: blank ? 'none' : 'numericResult', hasNumericResult: !blank, hasEvaluationDate: !blank, customAdditionalResults: [],
            ...(!blank ? { numericResult: { ...numeric }, numericResultNullable: numeric,
              evaluationDate: adjusted ? '2026-12-16T00:00:00Z' : '2026-12-09T00:00:00Z' } : {}),
          },
        };
      }),
    };
  });
  return { rows };
}

test('Kaggle keeps the tests rate, each configuration and the published digits', () => {
  const data = input();
  const rows = aggregateRows(data, day);
  assert.equal(rows.length, 14);
  assert.equal(new Set(rows.map(r => r.model)).size, 11);
  assert.equal(new Set(rows.map(r => r.setting)).size, 14);
  assert.equal(rows[3].date, '2026-12-09');
  const result = scoreValues(rows[3], false, board.exactMetrics);
  assert.equal(result.score, 33.3333333333333);
  assert.deepEqual(result.metrics, { fuzzingPassRate: 61.23456789, patchValidRate: 100, adjustedFuzzingPassRate: 0 });
  assert.equal('adjustedFuzzingPassRate' in rows[0].metrics!, false);
  data.rows[0].taskResults.reverse();
  assert.deepEqual(aggregateRows(data, day), rows);
});

test('Kaggle rejects changes in scope, coverage, versions, units, identities, rates or dates', () => {
  const edits: ((v: Data['rows']) => void)[] = [
    a => { a.pop(); }, a => { a[3] = a[2]; },
    a => { a[1].modelVersionConfigSlugNullable = a[1].modelVersionConfigSlug = a[2].modelVersionConfigSlug; },
    a => { a[0].candidateClass = 'agent'; }, a => { a[0].harnessName = 'Other'; },
    a => { a[0].modelVersionConfigNameNullable = 'mismatch'; },
    a => { a[0].taskResults.pop(); }, a => { a[0].taskResults[1].benchmarkTaskName = 'Tests Pass Rate'; },
    a => { a[0].taskResults[0].displayType = 'rawPercentages'; },
    a => { a[0].taskResults[0].taskVersion = 2; }, a => { a[0].taskResults[3].resultType = 'task'; },
    a => { a[0].taskResults[0].result.numericResult!.value = 0; },
    a => { a[0].taskResults[0].result.numericResultNullable!.value = a[0].taskResults[0].result.numericResult!.value = 1.01; },
    a => { a[0].taskResults[0].result.hasNumericResultPrivate = true; },
    a => { a[2].taskResults[3] = a[0].taskResults[3]; },
    a => { a[2].taskResults[0].result = a[0].taskResults[3].result; },
    a => { a[0].taskResults[3].result.hasNumericResult = true; },
    a => { a[0].taskResults[2].result.numericResult!.hasConfidenceInterval = true; },
    a => { a[0].taskResults[0].result.evaluationDate = '2026-11-31T00:00:00Z'; },
    a => { a[0].taskResults[2].result.evaluationDate = '2026-12-18T00:00:00Z'; },
    a => { a[3].taskResults[3].result.evaluationDate = '2027-01-01T00:00:00Z'; },
  ];
  for (const edit of edits) {
    const v = input();
    edit(v.rows);
    assert.throws(() => aggregateRows(v, day), /AutoPatchBench-Lite/);
  }
});
