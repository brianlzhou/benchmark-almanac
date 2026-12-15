import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { publicSubsetRows } from '../../leaderboards/metr-time-horizon-1-1-kaggle.ts';

function sample() {
  const names = [
    'METR TH1.1 Public-Source Subset Weighted Success Rate (31 Tasks)',
    'Total Steps', 'Total Tokens (M)', 'Total Cost ($)', ...Object.values(board.parts).map((p) => p.name),
  ];
  return {
    modelVersionName: 'GPT-4o',
    modelVersionSlug: 'gpt-4o-2024-08-06',
    taskResults: names.map((benchmarkTaskName, i) => ({
      benchmarkTaskName,
      result: { hasNumericResult: true, numericResultNullable: { value: [0.375, 2050, 3.25, 2.99][i] ?? 0 } },
    })),
  };
}

test('Kaggle METR keeps the published weighted rate, task zeroes and whole-run totals', () => {
  const row = sample();
  row.taskResults.reverse();
  const [r] = publicSubsetRows([row]);
  assert.equal(r.model, 'gpt-4o-2024-08-06');
  assert.equal(r.score, 37.5);
  assert.equal(r.metrics?.steps, 2050);
  assert.equal(r.metrics?.costUsd, 2.99);
  assert.equal(r.metrics?.tokensM, 3.25);
  assert.equal(r.cost, undefined);
  assert.equal(r.tokens, undefined);
  assert.equal(r.metrics?.task01, 0);
  assert.equal(Object.keys(r.metrics!).length, 41);
});

test('Kaggle METR rejects missing tasks, duplicate configurations and invalid results', () => {
  const row = sample();
  assert.throws(() => publicSubsetRows([row, row]), /repeated/);
  row.taskResults[4].result.hasNumericResult = false;
  assert.throws(() => publicSubsetRows([row]), /Invalid/);
  row.taskResults[4].result.hasNumericResult = true;
  row.taskResults[0].result.numericResultNullable.value = 55;
  assert.throws(() => publicSubsetRows([row]), /Invalid/);
  row.taskResults.pop();
  assert.throws(() => publicSubsetRows([row]), /columns/);
});
