import assert from 'node:assert/strict';
import test from 'node:test';
import { boardKindOf } from '../../../src/lib/board-updates.ts';
import { boardLabel, fixedSource } from '../../../src/lib/fixed-sources.ts';
import former from '../../leaderboards/hebrew-transcription-leaderboard-ivrit.ts';
import current from '../../leaderboards/ivrit-ai-hebrew-asr-nine.ts';

test('ivrit.ai keeps its five-set report separate from the current nine-set leaderboard', () => {
  const id = former.benchmark;
  assert.equal(boardLabel(id, boardKindOf(former), former), 'Report');
  assert.equal(fixedSource(id, former), 'report');
  assert.equal(boardKindOf(current), 'live');
  assert.equal(fixedSource(current.benchmark, current), undefined);
  assert.notEqual(id, current.benchmark);
  assert.deepEqual(former.archived, { date: '2026-12-01', url: former.feed });
  assert.equal(former.url.replace('/blob/', '/raw/'), former.feed);
  assert.equal(former.aliasesOnly, true);
  assert.equal(Object.keys(former.aliases ?? {}).length, 7);
  assert.equal(Object.keys(former.parts ?? {}).length, 5);
  assert.equal(Object.keys(current.parts ?? {}).length, 9);
});

test('the five-set reader rejects a changed CSV before parsing it', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('engine,model\nnew,entry\n'));
  await assert.rejects(() => former.fetch(), /five-dataset ivrit.ai snapshot changed/);
});
