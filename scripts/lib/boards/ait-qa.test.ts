import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aitRows } from '../../leaderboards/ait-qa.ts';
const body = `Version TaBERT TaPaS RCI Data subset TaBERT TaPaS RCI
Base 33.20 49.32 40.58 Overall accuracy 33.98 49.32 51.84
All T 33.39 43.88 48.54 KPI-driven 41.37 48.26 60.00
Partial T 33.98 46.80 51.84 Table-driven 31.08 50.0 48.64
Row header hierarchy 21.92 47.26 45.89 No row header hierarchy 38.75 50.39 54.20
Table 3: Accuracy of Table QA models on AIT-QA Paraphrase TaBERT TaPaS RCI
All correct 25.00 38.88 33.33 Any correct 29.17 30.55 34.72 All wrong 45.83 30.55 31.94
Table 4: Percentage of paraphrased question sets`;
test('AIT-QA keeps the three best orientations and all four answer slices', () => {
  const rows = aitRows(body);
  assert.deepEqual(
    rows.map((r) => r.score),
    [33.98, 49.32, 51.84],
  );
  assert.equal(rows[1].model, 'TaPaS Large (WikiSQL)');
  assert.equal(rows[0].metrics?.hierarchy, 21.92);
  assert.equal(rows[2].metrics?.mixed, 34.72);
  assert.ok(rows.every((r) => Object.keys(r.metrics ?? {}).length === 10));
});
test('AIT-QA rejects incomplete, misaligned or inconsistent paired tables', () => {
  for (const k of ['TaBERT', 'Overall accuracy', '30.55', '45.89']) assert.throws(() => aitRows(body.replace(k, '')));
  for (const [k, v] of [
    ['33.98', '33.9'],
    ['38.88', '48.88'],
    ['60.00', '600'],
  ])
    assert.throws(() => aitRows(body.replace(k, v)));
});
