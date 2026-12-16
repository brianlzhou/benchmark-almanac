import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/efm-aec-bim-engineering-audit.ts';
import { scoreValues } from '../score-precision.ts';

function cell(slug: string, version: number, value: number) {
  const numeric = { value, hasConfidenceInterval: false, hasUnevenConfidenceInterval: false };
  return {
    benchmarkTaskName: slug || '(Overall)',
    benchmarkTaskSlug: slug ? '/benchmarks/tasks/briankam1001/' + slug : '',
    displayType: slug ? 'percentages' : 'rawValues',
    taskVersion: version, taskVersionNullable: version, hasTaskVersion: true, resultType: 'task',
    result: {
      hasEvaluationDate: true, evaluationDate: '2026-12-15T21:23:08Z', resultCase: 'numericResult',
      hasNumericResult: true, numericResult: numeric, numericResultNullable: numeric, hasBooleanResult: false,
    },
  };
}

function sample() {
  return Array.from({ length: 6 }, (_, i) => ({
    modelVersionName: 'Model ' + i, modelVersionSlug: 'model-' + i, candidateClass: 'modelVersion',
    taskResults: [
      cell('', 1, 0.810325),
      cell('efm-aec-bim-engineering-audit-v1', 5, 0.5357),
      cell('efm-aec-bim-retrofit-design-aec4-0202', 4, 0.8),
      cell('efm-aec-bim-retrofit-rlvr-shaped-aec4-0202', 2, 0.9056),
      cell('efm-aec-bim-switchgear-loto-plan-aec4-0203', 3, 1),
    ],
  }));
}

test('EFM separates both retrofit scores and preserves the full four-score mean', async t => {
  const rows = sample();
  t.mock.method(globalThis, 'fetch', async () => Response.json({ rows }));
  rows[0].taskResults.reverse();
  const result = await board.fetch();
  assert.equal(result.length, 6);
  assert.deepEqual(scoreValues(result[0], false), {
    score: 81.0325, metrics: { permit: 53.57, retrofit: 80, intermediate: 90.56, plan: 100 }, cost: null,
  });
});

test('EFM rejects a different edition or a headline inconsistent with the components', async t => {
  const rows = sample();
  t.mock.method(globalThis, 'fetch', async () => Response.json({ rows }));
  rows[0].taskResults.splice(3, 1);
  await assert.rejects(board.fetch(), /task count changed/);
  rows[0] = sample()[0];
  rows[0].taskResults[3].taskVersion = rows[0].taskResults[3].taskVersionNullable = 1;
  await assert.rejects(board.fetch(), /task identity or version changed/);
  rows[0] = sample()[0];
  rows[0].taskResults[0] = cell('', 1, 0.81);
  await assert.rejects(board.fetch(), /overall score disagrees/);
});

test('EFM excludes a partial mean even when Kaggle supplies an overall result', async t => {
  const rows = sample();
  t.mock.method(globalThis, 'fetch', async () => Response.json({ rows }));
  Object.assign(rows[0].taskResults[4].result, {
    resultCase: 'booleanResult', hasNumericResult: false, numericResult: undefined, numericResultNullable: undefined,
    hasBooleanResult: true, booleanResult: false, booleanResultNullable: false,
  });
  const result = await board.fetch();
  assert.equal(result.length, 5);
  assert(!result.some(r => r.model === 'Model 0'));
});
