import assert from 'node:assert/strict';
import { test } from 'node:test';
import animation from '../../leaderboards/frontieranimation.ts';
import lab from '../../leaderboards/labatlas.ts';

test('the two fixed agent studies retain versioned citations, distinct measures and system labels', () => {
  for (const [board, revision, anchor] of [
    [animation, '2612.33372v1', 'S4.T1'],
    [lab, '2612.35038v1', 'S3.T1'],
  ] as const) {
    assert.equal(board.feed, 'https://arxiv.org/html/' + revision);
    assert.equal(board.url, board.feed + '#' + anchor);
    assert.equal(board.static, 'paper');
    assert.equal(board.harnesses, 'system');
    const keys = [...Object.keys(board.parts ?? {}), ...Object.keys(board.stats ?? {})];
    assert.equal(new Set(keys).size, keys.length);
  }
  assert.equal(animation.stats?.general.unit, 'score');
  assert.equal(animation.stats?.rubrics.unit, 'score');
  assert.equal(animation.stats?.components.unit, 'score');
  assert.equal(animation.stats?.kinematic.unit, '%');
  assert.equal(animation.stats?.totalM.unit, 'millions');
  assert.equal(lab.stats?.gcr.unit, '%');
  assert.equal(lab.stats?.mcr.unit, '%');
  assert.equal(lab.stats?.complete.unit, 'count');
  assert.equal(lab.stats?.met.unit, 'count');
});
