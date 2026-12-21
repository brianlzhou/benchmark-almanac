import test from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/ntbench.ts';

test('NTBench checks the December 10 article revision before reading its tables', async t => {
  assert.equal(board.feed, 'https://arxiv.org/html/2610.32531v1');
  t.mock.method(globalThis, 'fetch', async () => new Response('<article>Revised Table II</article>'));
  await assert.rejects(board.fetch(), /changed arXiv article/);
});
