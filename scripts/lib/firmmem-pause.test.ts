import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pausedBoard, pausedURL } from '../../src/lib/source-pauses.ts';
import firmMem from '../leaderboards/firmmem-bench.ts';
import { makeReader } from './discover/core.ts';

test('FirmMem and discovery pause on the Endex website before any request', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const discovery = makeReader('test', new AbortController().signal);
  assert.ok(pausedBoard(firmMem));
  assert.ok(pausedURL(firmMem.feed));
  assert.ok(pausedBoard({ url: 'https://example.org', feed: firmMem.feed }));
  assert.ok(pausedURL('https://WWW.Endex.ai.:443/research/firmmem-bench'));
  for (const url of ['https://notendex.ai/', 'https://endex.ai.example.org/', 'https://example.org/endex.ai',
    'https://app.endex.ai/']) assert.ok(!pausedURL(url), url);
  await assert.rejects(firmMem.fetch(), /paused/);
  await assert.rejects(discovery.text('https://www.endex.ai/research/firmmem-bench'), /paused/);
  assert.equal(net.mock.callCount(), 0);
});
