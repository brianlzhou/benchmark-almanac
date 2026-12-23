import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshot, updateLedger, type Ledger } from './first-seen.ts';

const board = 'medbench-opencompass-3';
const old = 'grok-2-dec-2024', corrected = 'grok-2-aug-2024';
const models = [{ id: old, released: '2024-12-12' }, { id: corrected, released: '2024-08-13' }];
type Row = [string, string, string | null, string | null, ...unknown[]];

function example(i: number) {
  const row: Row = [board, models[i].id, null, null, 78.5, models[i].released, null, null,
    { medKnowledge: 80.8, medLangGen: 77.7, medComplexInfer: 79.5, medSee: 77.7, medSafetyEthics: 77.1 },
    { run: '2025-08-13', open: false, ...(i ? { reportedRelease: models[i].released } : {}) }];
  const source = { url: 'https://medbench.opencompass.org.cn/leaderboard',
    feed: 'https://medbench.opencompass.org.cn/api/v1/base/evaluation/list/v3 (periodId=3, evaluationType=1,3)' };
  return { boards: { [board]: source }, rows: [row] };
}

function compare(a = example(0), b = example(1), entries: Ledger['rows'] = []) {
  const ledger: Ledger = { about: '', since: '2026-11-08', updated: '2026-12-23', boards: {}, columns: [], rows: entries };
  const found = updateLedger(ledger, snapshot(a, models), snapshot(b, models), '2026-12-24');
  return { rows: ledger.rows, posts: found.rows.length };
}

test('MedBench Grok-2 correction preserves a prior first day without inventing one', () => {
  assert.deepEqual(compare(), { rows: [], posts: 0 });
  const dated: Ledger['rows'][number] = [board, old, null, null, '2026-12-01'];
  assert.deepEqual(compare(example(0), example(1), [dated]), {
    rows: [dated, [board, corrected, null, null, '2026-12-01']], posts: 0,
  });
});

test('MedBench Grok-2 correction does not mask a different source, score or run', () => {
  for (const index of [2, 3, 4, 5, 6, 7, 8, 9]) {
    const b = example(1);
    b.rows[0][index] = index === 4 ? 78.6 : 'changed';
    assert.equal(compare(example(0), b).posts, 1);
  }
  const b = example(1);
  b.boards[board].feed += '?other';
  assert.equal(compare(example(0), b).posts, 1);
  assert.equal(compare(example(0), { ...example(1), rows: [example(0).rows[0], example(1).rows[0]] }).posts, 1);
});
