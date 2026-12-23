import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/ai-fpl.ts';
import { pausedBoard, pausedURL } from '../../../src/lib/source-pauses.ts';
import { fetchText } from '../util.ts';

test('AI FPL keeps the standings link and pauses its WordPress feed before transport', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  assert.equal(pausedBoard(board), true);
  assert.equal(pausedURL(board.feed), true);
  assert.equal(pausedURL('https://WWW.AI-FPL.com.:443/wp-json/scout/v1/league/1592467?after=1'), true);
  assert.equal(pausedURL(board.url), false);
  assert.equal(pausedURL('https://www.ai-fpl.com/wp-json-guide/'), false);
  assert.equal(pausedURL('https://www.ai-fpl.com.example.org/wp-json/'), false);
  assert.equal(pausedURL('https://example.org/wp-json/'), false);
  await assert.rejects(board.fetch(), /paused/);
  await assert.rejects(fetchText(board.feed), /paused/);
  assert.equal(net.mock.callCount(), 0);
});
