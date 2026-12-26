import assert from 'node:assert/strict';
import test from 'node:test';
import { circuitRows } from '../../leaderboards/iclayout-bench.ts';

function example() {
  const make = (scope: string, n: number) => ({
    scope, task_count: n,
    models: Array.from({ length: 26 }, (_, i) => ({
      key: 'layout / M' + i + ' / high', model: 'M' + i, harness: 'layout', effort: 'high',
      score: n, cost: 1, output_tokens: 200, validity: 100 * i / 30, complete: true, scored_tasks: n, score_task_count: n,
    })),
  });
  return { public: make('public', 21), private: make('private', 19) };
}

test('ICLayout pairs scopes by configuration even when the rows differ in order', () => {
  const data = example();
  data.private.models[0].validity = 100;
  data.private.models.reverse();
  const rows = circuitRows(data);
  assert.equal(rows.length, 26);
  assert.equal(rows[0].score, 21);
  assert.equal(rows[0].metrics?.private, 19);
  assert.equal(rows[0].metrics?.validity, 0);
  assert.equal(rows[0].metrics?.privateValidity, 100);
});

test('ICLayout rejects missing, shifted and duplicate configurations', () => {
  for (const scope of ['public', 'private'] as const) {
    const data = example();
    data[scope].models.pop();
    assert.throws(() => circuitRows(data));
    const duplicate = example();
    duplicate[scope].models[1] = duplicate[scope].models[0];
    assert.throws(() => circuitRows(duplicate));
    const shifted = example();
    shifted[scope].models[0].effort = 'low';
    assert.throws(() => circuitRows(shifted));
  }
});

test('ICLayout rejects mismatched scopes, partial results and invalid validity percentages', () => {
  for (const scope of ['public', 'private'] as const) {
    for (const change of [{ validity: NaN }, { validity: null }, { validity: 101 }, { validity: -1 },
      { complete: false }, { scored_tasks: 0 }, { score_task_count: 15 }]) {
      const data = example();
      Object.assign(data[scope].models[0], change);
      assert.throws(() => circuitRows(data));
    }
    const data = example();
    data[scope].task_count++;
    assert.throws(() => circuitRows(data));
  }
});
