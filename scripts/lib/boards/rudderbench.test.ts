import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/rudderbench.ts';

test('RudderBench reads v1 only and rejects a substituted results grid', async t => {
  const feed = 'https://arxiv.org/html/2612.09477v1';
  assert.equal(board.static, 'paper');
  assert.equal(board.url, feed + '#S8.T9');
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, feed);
    return new Response('RudderBench 2,200 48,400 <figure id="S8.T9"><table><tr><td>Changed</td></tr></table></figure>');
  });
  await assert.rejects(board.fetch(), /revised source table/);
  assert.equal(fetch.mock.callCount(), 1);
});
