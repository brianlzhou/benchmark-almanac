import test from 'node:test';
import assert from 'node:assert/strict';
import { embodiedRows } from '../../leaderboards/embodiedeval.ts';
function candidate(model: string) {
  return {
    model,
    attr_qa_sr: 1,
    spatial_qa_sr: 2,
    nav_sr: 3,
    nav_gcs: 4,
    nav_spl: 5,
    obj_inter_sr: 6,
    obj_inter_gcs: 7,
    obj_inter_spl: 8,
    social_inter_sr: 9,
    social_inter_gcs: 10,
    social_inter_spl: 11,
    overall_sr: 12,
    overall_gcs: 13,
  };
}
const models = Array.from({ length: 19 }, (_, i) => candidate('Model ' + i));
test('EmbodiedEval ranks by overall success and separates the published comparison', () => {
  const [r, ...rest] = embodiedRows([candidate('Random'), candidate('Human'), candidate('Gemini-Pro'), ...models]);
  assert.equal(rest.length, 19);
  assert.equal(r.score, 12);
  assert.equal(r.metrics?.overall_gcs, 13);
  assert.equal(r.metrics?.paper_overall_sr, 14.33);
  assert.equal(r.metrics?.paper_overall_gcs, 19.26);
  assert.equal(r.metrics?.obj_inter_sr, 6);
  assert.equal(r.metrics?.obj_inter_spl, 8);
  assert.equal(rest[0].metrics?.paper_overall_sr, undefined);
  assert.match(r.model, /snapshot unspecified/);
  assert.equal(embodiedRows([{ ...candidate('InternVL2-Llama3-76B'), overall_sr: 0 }, ...models])[0].params, 76);
});
test('EmbodiedEval rejects duplicate, malformed and truncated entries', () => {
  for (const last of [
    models[0],
    null,
    candidate('  '),
    { ...candidate('X'), obj_inter_sr: null },
    { ...candidate('X'), social_inter_gcs: 100.01 },
    { ...candidate('X'), overall_sr: '42' },
    { ...candidate('X'), extra: 34 },
  ])
    assert.throws(() => embodiedRows([...models, last]), /EmbodiedEval/);
  assert.throws(() => embodiedRows(models), /expected at least/);
});
