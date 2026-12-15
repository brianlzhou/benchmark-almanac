import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { persianRows } from '../../leaderboards/persianmedqa.ts';
test('PersianMedQA keeps zeroes, rounds the reported means and limits specialties to Figure 7', () => {
  const rows = persianRows();
  assert.equal(rows.length, 41);
  assert.equal(new Set(rows.map((r) => r.model)).size, 41);
  assert.equal(rows.filter((r) => Object.keys(r.metrics!).length === 25).length, 19);
  assert.equal(rows.filter((r) => Object.keys(r.metrics!).length === 2).length, 22);
  const last = rows.find((r) => r.model === 'PersianLLaMA-13B');
  assert.equal(last?.score, 0);
  for (const { model, score, metrics: m } of rows)
    assert.ok(Math.abs((m!.persian + m!.english) / 2 - score) < 0.011, model);
});
test('PersianMedQA invalidates Table 4 and Figure 7 after a PDF change', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('other'));
  await assert.rejects(board.fetch(), /chart changed/);
});
