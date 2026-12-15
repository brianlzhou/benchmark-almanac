import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { icelandicRows } from '../../leaderboards/icelandic-math-eval.ts';
test('Icelandic Math Eval reports each full mode and pools levels across both', () => {
  const rows = icelandicRows();
  assert.deepEqual(
    rows.map((r) => [r.score, r.metrics?.noChoices]),
    [
      [85.2, 76.92],
      [93.48, 88.61],
      [96.01, 89.19],
    ],
  );
  assert.equal(Object.keys(board.parts!).length, 18);
  const n = [99, 206, 247, 242, 133, 64, 22, 8, 5, 1];
  for (const r of rows) {
    const m = r.metrics!;
    const avg = n.reduce((s, v, i) => s + v * m['level' + (i + 1)], 0) / 1027;
    assert.ok(Math.abs(avg - (r.score + m.noChoices) / 2) < 0.06, r.model);
  }
  assert.equal(rows[2].metrics?.numeric, 95.28);
  assert.equal(rows[0].metrics?.image, 61.2);
});
test('Icelandic Math Eval invalidates transcriptions after a PDF change', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('other'));
  await assert.rejects(board.fetch(), /chart changed/);
});
