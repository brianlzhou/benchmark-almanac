import test from 'node:test';
import assert from 'node:assert/strict';
import { boardKindOf, daysSinceRead } from '../../src/lib/board-updates.ts';
import { boardLabel } from '../../src/lib/fixed-sources.ts';

const retrieved = '2026-12-01';
const failed = { date: '2026-12-02', error: 'unavailable' };
const fixed = { static: 'paper' as const, retrieved };
const mixed = { ...fixed, sources: { additional: { url: 'https://example.org' } } };

test('a paused source stays paused on the day of its last successful read', () => {
  const feed = 'https://robocolosseum.ai/api/standings';
  assert.equal(boardKindOf({ ...mixed, feed }, retrieved), 'paused');
  assert.equal(boardKindOf({ ...fixed, feed, failed }, '2026-12-12'), 'paused');
  assert.equal(boardLabel('example', 'paused'), 'Paused');
  assert.equal(boardKindOf({ ...fixed, url: 'https://rrc.cvc.uab.es/?ch=28&com=evaluation',
    feed: 'https://zenodo.org/records/11549943/files/evaluations.tar.bz2?download=1' }), 'paper');
});

test('a failed or local reader stops after seven days relative to the last sync', () => {
  for (const board of [{ retrieved, failed }, { retrieved, local: true }]) {
    assert.equal(boardKindOf(board, '2026-12-07'), 'live');
    assert.equal(boardKindOf(board, '2026-12-08'), 'stopped');
    assert.equal(daysSinceRead(board, '2026-11-30'), 0);
    assert.equal(boardKindOf(board), 'live');
  }
  assert.equal(boardKindOf({ ...fixed, failed }, '2026-12-08'), 'stopped');
  assert.equal(boardLabel('example', 'stopped'), 'Stopped');
});

test('the fixed primary table and additional live feed have distinct meanings', () => {
  assert.equal(boardKindOf(undefined), 'none');
  assert.equal(boardKindOf(fixed, '2026-12-20'), 'paper');
  assert.equal(boardKindOf(mixed, '2026-12-20'), 'live');
  assert.equal(boardKindOf({ retrieved }, '2026-12-20'), 'live');
});
