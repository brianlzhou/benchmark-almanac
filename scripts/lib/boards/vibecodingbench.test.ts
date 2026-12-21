import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/vibecodingbench.ts';
import { eligibleRuns, mockLeaderboard, voidHeadline } from '../../../src/lib/score-eligibility.ts';
import type { Score } from '../../../src/lib/types.ts';

test('VibeCodingBench rejects updates even if the dashboard bundle comes back', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => new Response('unexpected read'));
  await assert.rejects(board.fetch(), /labels these results as mock/);
  assert.equal(request.mock.callCount(), 0);
  assert.match(mockLeaderboard(board.benchmark)!, /\/blob\/[a-f0-9]{40}\/packages\/dashboard\/src\/data\/leaderboard\.json$/);
});

test('mock data cannot rank tracked or unlisted entries or supply part scores', () => {
  const run: Score = { benchmark: board.benchmark, model: 'demo', source: 'leaderboard', value: 89.15, unit: 'score',
    metrics: { functional: 85, openJudgeAcc: 88 }, info: { verified: true } };
  const other = { ...run, benchmark: 'vibecodingbench-2' };
  assert.equal(voidHeadline(run.benchmark), true);
  assert.equal(voidHeadline(run.benchmark, true), true);
  assert.equal(mockLeaderboard(other.benchmark), undefined);
  assert.deepEqual(eligibleRuns([run, { ...run, model: '', name: 'Agent', info: undefined }, other]), { ranked: [other], parts: [] });
});
