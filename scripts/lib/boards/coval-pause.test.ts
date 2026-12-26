import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pausedBoard, pausedURL } from '../../../src/lib/source-pauses.ts';
import stt from '../../leaderboards/coval-stt-wer.ts';
import tts from '../../leaderboards/coval-tts-ttfa.ts';
import voice from '../../leaderboards/coval-voice-benchmarks.ts';

test('Coval excludes crawlers on its aggregate host and permits public metric pages', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  for (const board of [stt, tts, voice]) {
    assert.ok(pausedBoard(board));
    assert.ok(pausedURL(board.feed));
    assert.ok(!pausedURL(board.url));
    await assert.rejects(board.fetch(), /paused/);
  }
  assert.ok(pausedURL('https://BENCHMARKS-API-6WXGP27P2A-UE.A.RUN.APP.:443/v1/results/aggregates'));
  assert.ok(!pausedURL('https://benchmarks-api-6wxgp27p2a-ue.a.run.app.example.org/'));
  assert.ok(!pausedURL('https://other.a.run.app/'));
  assert.ok(!pausedURL('https://benchmarks.coval.ai/benchmarks/time-to-final-segment'));
  assert.equal(net.mock.callCount(), 0);
});
