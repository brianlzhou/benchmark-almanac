import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proofBenchEdition, proofSource, retainsProofRuns, type ProofShard } from './epoch-proofbench.ts';

const row = { Source: proofSource, Accuracy: '0.18', 'Latency (seconds)': '642.285', Notes: '' };
const model = 'inkling-2-mini';
function board(id: string, latency: number): ProofShard['rows'][number] {
  return [id, model, null, null, 18, '2026-11-20', null, null, { latency }];
}
const current = board('proofbench-1-1', 642.28);

test('ProofBench keeps explicit editions separate even if only the other edition lists a model', () => {
  const rows = [current];
  assert.equal(proofBenchEdition({ ...row, Notes: 'ProofBench v1.0-era value' }, model, { rows }), 'proofbench');
  assert.equal(proofBenchEdition({ ...row, Notes: 'ProofBench v1.1 re-grade' }, model, { rows: [] }), 'proofbench-1-1');
  assert.equal(proofBenchEdition({ ...row, Notes: 'pending v1.1' }, model, { rows }), undefined);
});

test('unmarked ProofBench copies require one Vals match on model, score and latency', () => {
  const rows = [board('proofbench', 642.6), current];
  assert.equal(proofBenchEdition(row, model, { rows }), 'proofbench-1-1');
  assert.equal(proofBenchEdition(row, model, { rows: [board('proofbench', 642.28)] }), 'proofbench');
  assert.equal(proofBenchEdition(row, model, { rows: [...rows, board('proofbench', 642.28)] }), undefined);
  for (const edit of [{ Source: '' }, { Accuracy: '0.181' }, { Accuracy: '' }, { Accuracy: 'NaN' },
    { 'Latency (seconds)': '642.3' }, { 'Latency (seconds)': '' }]) {
    assert.equal(proofBenchEdition({ ...row, ...edit }, model, { rows }), undefined);
  }
  assert.equal(proofBenchEdition(row, 'other-model', { rows }), undefined);
  assert.equal(proofBenchEdition(row, undefined, { rows }), undefined);
});

test('ProofBench refuses to drop or overwrite a previous observation', () => {
  const first = ['proofbench', 'a', 18], second = ['proofbench-1-1', 'b', 100];
  assert.equal(retainsProofRuns([first], [second, first]), true);
  assert.equal(retainsProofRuns([first, first], [first, second]), false);
  assert.equal(retainsProofRuns([first, second], [second, first, first]), true);
  assert.equal(retainsProofRuns([first], [['proofbench', 'a', 19]]), false);
});
