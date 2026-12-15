import { test } from 'node:test';
import assert from 'node:assert/strict';
import { miniRows } from '../../leaderboards/babyvision-mini.ts';
const article =
  'BabyVision-Mini (20 questions) average pass@1 accuracy for 3 random runs /static/images/babyvision/bars.jpg';
test('BabyVision-Mini uses only six model bars and 60 attempts', () => {
  const rows = miniRows(article);
  assert.equal(rows.length, 6);
  assert.deepEqual(
    rows.map((r) => r.metrics?.correct),
    [3, 6, 6, 8, 12, 27],
  );
  assert.deepEqual(
    rows.map((r) => r.score),
    [5, 10, 10, 800 / 60, 20, 45],
  );
  assert.ok(rows.every((r) => r.trials === 3));
});
test('BabyVision-Mini rejects a different test, changed runs, mismatched bars and fractional answers', () => {
  for (const target of ['20 questions', '3 random runs', 'bars.jpg'])
    assert.throws(() => miniRows(article.replace(target, 'changed')), /protocol changed/);
  const bars: [string, number, number][] = [
    ['Grok4', 1718, 1013],
    ['Claude4.5-Opus', 1636, 972],
    ['Qwen3-VL-Plus', 1636, 972],
    ['Doubao-Seed-1.8', 1581, 945],
    ['GPT5.2', 1470, 890],
    ['Gemini3-Pro-Preview', 1055, 686],
  ];
  bars[0][2] = 972;
  assert.throws(() => miniRows(article, bars), /disagree/);
  bars[0][2] = 1008;
  assert.throws(() => miniRows(article, bars), /scoring scale/);
  assert.throws(() => miniRows(article, bars.slice(1)), /model labels/);
});
