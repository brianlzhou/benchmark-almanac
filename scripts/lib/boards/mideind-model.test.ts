import assert from 'node:assert/strict';
import test from 'node:test';
import { makeResolver } from '../models.ts';
import { mideindRows } from '../../leaderboards/icelandic-wikiqa.ts';
import { mideindModel } from './mideind-model.ts';

const name = 'DeepSeek V4.1 Flash';
const card = 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-';
const provider = 'together_ai/deepseek-ai/DeepSeek-V4.1-Flash-';
const old = { display_name: name, model_url: card + '1017', model: provider + '1017' };
const current = { display_name: name + ' (1214)', model_url: card + '1214', model: provider + '1214-spot' };

test('the older Miðeind label still identifies the October release after the December release', () => {
  const resolve = makeResolver();
  assert.equal(resolve(old.display_name, '2026-10-19')?.id, 'deepseek-v4-1-flash');
  assert.equal(resolve(mideindModel(old), '2026-10-19')?.id, 'deepseek-v4-1-flash-1017');
  assert.equal(mideindModel({ ...old, display_name: name + ' (1017)' }), mideindModel(old));
  assert.equal(resolve(mideindModel(current))?.id, 'deepseek-v4-1-flash-1214');
  assert.equal(mideindModel({ ...current, model: 'deepseek/deepseek-flash' }), mideindModel(current));
  assert.equal(mideindModel({ ...old, display_name: 'DeepSeek V4 Pro' }), 'DeepSeek V4 Pro');
});

test('an unpinned route, a conflicting version or a different publisher cannot identify a checkpoint', () => {
  for (const entry of [
    { ...old, model: 'deepseek/deepseek-flash' },
    { ...old, model: provider + '1214' },
    { ...old, display_name: 'DeepSeek-V4.1-Flash-1214' },
    { ...current, display_name: name + ' (1017)' },
    { ...old, model_url: card.replace('deepseek-ai/', 'another-owner/') + '1017' },
    { ...old, model_url: card.replace('huggingface.co/', 'huggingface.co.invalid/') + '1017' },
    { ...old, model_url: '' },
    { ...old, model_url: card + '1017-other' },
    { ...old, model: provider + '1017-alt' },
    { ...old, model_url: card + '9999', model: provider + '9999' },
  ]) assert.throws(() => mideindModel(entry), /checkpoint/);
});

test('the same effort for two versions stays separate, duplicate names of the same version fail', async t => {
  const details = { tools: [], thinking: 'off', params_b: 763, license: 'mit',
    scores: { qa: { result: 0.31 } }, benchmark_evaluated_at: { qa: '2026-10-19' } };
  const models = [{ ...details, ...old }, { ...details, ...current }];
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    benchmarks: [{ id: 'qa', primary_metric: 'result' }], models,
  }));
  const rows = await mideindRows('qa', 'result', {}, 2);
  assert.deepEqual(rows.map(r => [r.model, r.setting]), [
    ['DeepSeek-V4.1-Flash-1017', 'off'], ['DeepSeek-V4.1-Flash-1214', 'off'],
  ]);
  models.push({ ...details, ...old, display_name: name + ' (1017)' });
  await assert.rejects(mideindRows('qa', 'result', {}, 2), /Duplicate/);
});
