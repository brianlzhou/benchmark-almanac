import assert from 'node:assert/strict';
import { test } from 'node:test';
import emotion from '../../leaderboards/emotion-dair-ai.ts';
import { scoreValues } from '../score-precision.ts';

function fixture() {
  const rows = Array.from({ length: 201 }, (_, i) => {
    const score = i === 200 ? null : 0.37215 + i / 100000;
    return { model: { name: 'model-' + i }, score, subsetScores: { default: { test: score } }, trainedOn: [true, false, null][i % 3] };
  });
  return { task: { name: 'EmotionClassification', mainScore: 'accuracy', sourceDataset: 'mteb/emotion' }, subsets: ['default'], splits: ['test'], rows };
}

test('Emotion keeps separate scores, excludes incomplete submissions and preserves unknown overlap', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json(fixture()));
  const rows = await emotion.fetch();
  assert.equal(rows.length, 200);
  const byModel = new Map(rows.map((r) => [r.model, scoreValues(r, false)]));
  assert.equal(byModel.get('model-0')!.score, 37.215);
  assert.equal(byModel.get('model-1')!.score, 37.216);
  assert.deepEqual([0, 1, 2].map((i) => byModel.get('model-' + i)!.metrics.trainedOn), [1, 0, undefined]);
});

test('Emotion rejects the corrected split or a conflict with the published test score', async (t) => {
  const data = fixture();
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  data.task.name += '.v2';
  await assert.rejects(emotion.fetch(), /task changed/);
  data.task.name = 'EmotionClassification';
  data.rows[0].subsetScores.default.test = 0.891;
  await assert.rejects(emotion.fetch(), /inconsistent score/);
});
