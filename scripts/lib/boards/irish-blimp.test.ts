import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { irishRows } from '../../leaderboards/irish-blimp.ts';
test('Irish-BLiMP separates grammar categories from alternate prompts', () => {
  const rows = irishRows();
  assert.equal(rows.length, 10);
  const counts = [312, 120, 40, 90, 30, 30, 60, 170, 50, 41, 71];
  const parts = Object.keys(board.parts!);
  assert.equal(parts.length, 11);
  for (const r of rows) {
    assert.equal(Object.keys(r.metrics!).length, 14);
    const average = parts.reduce((s, p, i) => s + counts[i] * r.metrics![p], 0) / 1014;
    assert.ok(Math.abs(average - r.score) < 0.06, r.model);
  }
  assert.equal(rows.find((r) => r.model === 'gpt-5')?.metrics?.fewShot, 81.1);
  assert.equal(rows.find((r) => r.model === 'claude-sonnet-4.5')?.metrics?.context, 1.4);
  assert.match(rows.find((r) => r.model.startsWith('gemini'))!.model, /snapshot unspecified/);
});
test('Irish-BLiMP invalidates both figures after a PDF change', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('other'));
  await assert.rejects(board.fetch(), /chart changed/);
});
