import test from 'node:test';
import assert from 'node:assert/strict';
import { epochSupplementTable } from './epoch-runs.ts';

const before = 'EBR-bench (before practice)';
const public13 = 'FrontierMath-2025-02-28-Public';
const public4 = 'FrontierMath-Tier-4-2025-07-01-Public';
const row = (task = before) => ({
  task, original_task_name: task, id_runs: 'one', model: 'version_max', id_model_version: 'version_max', Status: 'Success',
  'Best score (across scorers)': '0', best_score: '0', mean_score: '0', stderr: '0.125', 'task version': '1.2.3',
  'Unique display name': 'Model (max)', started_at: '2026-11-18T13:45:56.000Z',
});
const date = '2026-12-17';

test('secondary Epoch runs keep task, version and setting separate from every main score', () => {
  const feeds = [row(), row(public13), row(public4), row('EBR-bench'), row('OEIS Open'), row('OEIS Open Lite'),
    row('FrontierMath-2025-02-28-Private'), row('FrontierMath-Tier-4-2025-07-01-Private'),
    row('FrontierMath-Tiers-1-3-v2-Private'), { ...row(), Status: 'Failure' }];
  for (const [id, task] of [['ebr-bench', before], ['frontiermath', public13], ['frontiermath-tier-4', public4]] as const) {
    const t = epochSupplementTable(id, date, feeds);
    assert.ok(t.locator.includes(task));
    assert.deepEqual(t.rows, [{ label: 'version_max', setting: 'Model (max) · Task version 1.2.3 · 2026-11-18', values: [0, 0, 12.5] }]);
    assert.equal(t.columns[2].better, null);
  }
});

test('secondary Epoch runs reject changed identities, missing values and repeated IDs', () => {
  const load = (rows: Record<string, string>[]) => epochSupplementTable('ebr-bench', date, rows);
  const broken: Record<string, string>[] = [
    { id_runs: '' }, { model: 'wrong' }, { id_model_version: '' }, { original_task_name: 'EBR-bench' },
    { started_at: '2026-02-30T00:00:00.000Z' }, { 'Best score (across scorers)': ' ' }, { best_score: '0.5' },
    { mean_score: 'NaN' }, { mean_score: '0.2' }, { stderr: '-0.01' }, { stderr: '25' },
    { stderr: '0x0' }, { started_at: '2026-11-18T13:45:56' },
    { Scores: 'verification_code:0±0.12' }, { Scores: 'ebr_scorer:0.02±0.12' }, { Scores: 'ebr_scorer:0±0.13, extra:0±0.01' },
    { Scores: '' }, { Scores: 'ebr_scorer:0±0.14' },
  ];
  for (const diff of broken) assert.throws(() => load([{ ...row(), ...diff }]));
  assert.throws(() => load([row(), row()]));
  assert.throws(() => load([row(), { ...row(), id_runs: 'two', 'Unique display name': 'Alternate label' }]));
  assert.throws(() => load([row('EBR-bench')]));
});

test('check rounded scorer summaries without changing the full run precision', () => {
  const r = { ...row(), Scores: 'ebr_scorer:0±0.12' };
  const later = { ...r, id_runs: 'two', started_at: '2026-11-19T00:00:00Z' };
  assert.deepEqual(epochSupplementTable('ebr-bench', date, [r, later]).rows.map(x => x.values), [[0, 0, 12.5], [0, 0, 12.5]]);
  const score = { ...row(public13), Scores: 'verification_code:0±0.13' };
  assert.deepEqual(epochSupplementTable('frontiermath', date, [score]).rows[0].values, [0, 0, 12.5]);
});
