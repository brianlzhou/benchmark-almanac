import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fiveQuestionRows } from '../../leaderboards/the-aggregate-trip-outcome-prediction.ts';

test('Trip results stay tied to the five-question release when the publisher reuses the feed', () => {
  const row = { model: 'Example', setting: 'max reasoning, 5 questions', score: 50, date: '2026-11-17' };
  const old = { ...row, metrics: { items: 5 } };
  assert.deepEqual(fiveQuestionRows([old]), [row]);
  assert.throws(() => fiveQuestionRows([old, old]), /five-question/);
  for (const change of [
    { metrics: { items: 16 } }, { setting: 'max reasoning, 16 questions' },
    { date: '2026-12-15' }, { score: NaN }, { score: 101 },
  ]) assert.throws(() => fiveQuestionRows([{ ...old, ...change }]), /five-question/);
});
