import assert from 'node:assert/strict';
import test from 'node:test';
import original from '../../leaderboards/cursorbench.ts';
import current from '../../leaderboards/cursorbench-4-1.ts';
import { pausedBoard, pausedURL } from '../../../src/lib/source-pauses.ts';
import { boardKindOf } from '../../../src/lib/board-updates.ts';
import { makeReader } from '../discover/core.ts';

test('Direct CursorBench sources pause before a board or discovery request', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const discovery = makeReader('test', new AbortController().signal);
  for (const board of [original, current]) {
    assert.ok(pausedBoard(board));
    assert.equal(boardKindOf({ ...board, failed: { date: '2026-12-23', error: 'previous failure' } }), 'paused');
    await assert.rejects(board.fetch(), /paused/);
    await assert.rejects(discovery.text(board.url), /paused/);
  }
  assert.equal(net.mock.callCount(), 0);
});

test('CursorBench pauses apply only to the direct source paths', () => {
  for (const url of [
    'https://WWW.CURSOR.COM.:443/cursorbench/?v=4',
    'https://cursor.com/cursorbench/results',
    'https://cursor.com/evals',
    'https://www.cursor.com/blog/composer-2#table',
  ]) assert.ok(pausedURL(url), url);
  for (const url of [
    'https://cursor.com/cursorbench-info',
    'https://cursor.com/evals-docs',
    'https://cursor.com/blog/composer-20',
    'https://cursor.com.example.org/cursorbench',
    'https://notcursor.com/cursorbench',
    'https://example.org/?source=https://cursor.com/cursorbench',
  ]) assert.ok(!pausedURL(url), url);
});
