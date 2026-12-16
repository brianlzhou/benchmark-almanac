import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/aa-lcr-1-1.ts';

function cell(benchmarkTaskName: string, value = 0.5) {
  return { benchmarkTaskName, result: { numericResultNullable: { value }, evaluationDate: '2026-11-23T22:49:45Z' } };
}

function tasks(overall: string) {
  const parts = Array.from({ length: 100 }, (_, i) => cell('aa-lcr/task-' + String(i + 1).padStart(3, '0'), i % 2));
  return [...parts, cell(overall)];
}

for (const name of ['(Overall)', 'Overall Score']) {
  test('AA-LCR reads the dated ' + name + ' and all 100 tasks including zeroes', async t => {
    const row = { modelVersionName: 'Sample', taskResults: tasks(name) };
    t.mock.method(globalThis, 'fetch', async () => Response.json({ rows: [row] }));
    const [result] = await board.fetch();
    assert.equal(result.score, 50);
    assert.equal(result.date, '2026-11-23');
    assert.equal(Object.keys(result.metrics!).length, 100);
    assert.equal(result.metrics!.aaLcrTask001, 0);
    assert.equal(result.metrics!.aaLcrTask100, 100);
  });
}

test('AA-LCR rejects unknown, ambiguous or incomplete results instead of refreshing part of the board', async t => {
  const good = tasks('Overall Score');
  const row = { modelVersionName: 'Sample', taskResults: good };
  t.mock.method(globalThis, 'fetch', async () => Response.json({ rows: [
    { modelVersionName: 'Complete', taskResults: good }, row,
  ] }));
  for (const bad of [
    tasks('Average'), [...good, cell('(Overall)')], good.slice(1), [...good, good[1]],
    [...good.slice(0, -1), cell('Overall Score', 0.8)],
  ]) {
    row.taskResults = bad;
    await assert.rejects(board.fetch(), /aa-lcr/i);
  }
});
