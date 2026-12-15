import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pausedBoard, pausedURL } from '../../src/lib/source-pauses.ts';
import { fetchBytes, fetchJson, fetchText } from './util.ts';
import { makeReader } from './discover/core.ts';

test('a pause follows the exact host and its subdomains, including a separate feed', () => {
  assert.ok(pausedURL('https://voicearena.com'));
  assert.ok(pausedURL('https://www.VoiceArena.com.:443/leaderboard'));
  assert.ok(pausedBoard({ url: 'https://example.org', feed: 'https://voicearena.com/results' }));
  assert.ok(pausedBoard({ url: 'https://voicearena.com', feed: 'https://example.org' }));
  assert.ok(!pausedBoard());
  for (const url of ['https://notvoicearena.com', 'https://voicearena.com.example.org', 'https://example.org/voicearena.com',
    'https://other.supabase.co/', 'https://github.com/Voice-Arena/Garble-Bench']) assert.ok(!pausedURL(url), url);
});

test('the shared readers stop before a request to a paused source', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  const url = 'https://voicearena.com/test';
  for (const read of [fetchText, fetchJson, fetchBytes, reader.text, reader.json, reader.bytes, reader.request]) {
    await assert.rejects(read(url), /paused/);
  }
  assert.equal(net.mock.callCount(), 0);
});
