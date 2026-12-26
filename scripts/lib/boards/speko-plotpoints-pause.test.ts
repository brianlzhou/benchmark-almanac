import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pausedBoard, pausedURL } from '../../../src/lib/source-pauses.ts';
import llm from '../../leaderboards/speko-llm-benchmark-v3.ts';
import tenTurns from '../../leaderboards/speko-s2s-10-turn.ts';
import twentyTurns from '../../leaderboards/speko-s2s-20-turn.ts';
import sixScenarios from '../../leaderboards/speko-s2s-six-scenarios.ts';
import stt from '../../leaderboards/speko-stt-benchmark.ts';
import tts from '../../leaderboards/speko-tts-benchmark.ts';
import round1 from '../../leaderboards/plotpoints-round-1.ts';
import round2 from '../../leaderboards/plotpoints-round-2.ts';
import round3 from '../../leaderboards/plotpoints-round-3.ts';
import round4 from '../../leaderboards/plotpoints-round-4.ts';
import { makeReader } from '../discover/core.ts';

test('Speko website imports stop before a leaderboard or discovery request', async t => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  for (const board of [llm, tenTurns, twentyTurns, sixScenarios, stt, tts]) {
    assert.ok(pausedBoard(board));
    assert.ok(pausedURL(board.url));
    assert.ok(pausedURL(board.feed));
    await assert.rejects(board.fetch(), /paused/);
    await assert.rejects(reader.text(board.url), /paused/);
  }
  assert.ok(pausedURL('https://WWW.Speko.com.:443/benchmarks/stt'));
  assert.ok(!pausedURL('https://speko.com.example.org/benchmarks/llm'));
  assert.ok(!pausedURL('https://example.org/speko.com/benchmarks/llm'));
  assert.equal(net.mock.callCount(), 0);
});

test('PlotPoints API imports stop before the request while leaderboard pages remain available', async t => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  for (const board of [round1, round2, round3, round4]) {
    assert.ok(pausedBoard(board));
    assert.ok(pausedURL(board.feed));
    assert.ok(!pausedURL(board.url));
    await assert.rejects(board.fetch(), /paused/);
    await assert.rejects(reader.text(board.feed!), /paused/);
  }
  assert.ok(pausedURL('https://PLOTLIGHTSTUDIOS.com.:443/api/plotpoints?round=1'));
  assert.ok(!pausedURL('https://plotlightstudios.com.example.org/api/plotpoints/leaderboard'));
  for (const path of ['/plotpoints/round/04', '/api/og/cover', '/api/published-media/image', '/api/published-persona-media/image']) {
    assert.ok(!pausedURL('https://plotlightstudios.com' + path));
  }
  assert.equal(net.mock.callCount(), 0);
});
