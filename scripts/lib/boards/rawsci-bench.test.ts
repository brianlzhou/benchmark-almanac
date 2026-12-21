import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/rawsci-bench.ts';
import { fixedSource } from '../../../src/lib/fixed-sources.ts';

test('RawSci keeps the 54-benchmark edition and rejects the larger release before reading scores', async t => {
  const revision = 'ae4aef06a7a78b8e9f7e22ecc431a0c9576fb1a7';
  assert.equal(fixedSource(board.benchmark, board), 'report');
  assert.equal(board.feed, 'https://raw.githubusercontent.com/kejunying-lab/RawSci-Bench/' + revision + '/README.md');
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(url, board.feed);
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    return new Response('RawSci-Bench: 61 benchmarks, including 52 text benchmarks');
  });
  await assert.rejects(board.fetch(), /release changed at README.md/);
  assert.equal(fetch.mock.callCount(), 1);
});
