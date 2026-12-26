import test from 'node:test';
import assert from 'node:assert/strict';
import board, { aacBenchRows } from '../../leaderboards/aac-bench.ts';

const config = ['backend: gemini_live','api_model: gemini-3.8-live','output: tool','prompt: {}','max_concurrency: 0',
  'retries: 4','timeout_s: 120','temperature: 0.0','sessions_per_key: 3','key_rest_s: 60','text_turn: client_content'].join('\n');
const policy = ['initiative','verbosity','delivery','addressee','disclosure'];
const per = (score: number) => Object.fromEntries(policy.map(k => [k,score]));
const lab = { f1_lab:64, r_lab:62, p_lab:67, far_lab:6 };
const data = {
  n_all:2254, n_lab:523, answers:1065, policies:policy, samples:[],
  humans:['Human (majority)','Human (at least 1)'].map(name => ({name,...lab,per:per(64)})),
  models:[
    ['MiMo-V2.6-Flash','Xiaomi','309B (15B act.)','XiaomiMiMo/MiMo-V2.6-Flash'],
    ['Gemini-3.8-Live','Google','-','https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-8-live-extended-thinking/'],
    ['Qwen3-Omni-30B','Alibaba Qwen','30B (3B act.)','Qwen/Qwen3-Omni-30B-A3B-Instruct'],
    ['Step-Audio-R1.1','StepFun','33B','stepfun-ai/Step-Audio-R1.1'],
    ['Phi-4-MM','Microsoft','5.6B','microsoft/Phi-4-multimodal-instruct'],
    ['Qwen2.5-Omni-7B','Alibaba Qwen','7B','Qwen/Qwen2.5-Omni-7B'],
    ['Kimi-Audio-7B','Moonshot AI','7B','moonshotai/Kimi-Audio-7B-Instruct'],
  ].map(([name,org,params,path],i) => ({
    name, org, params, url: (i === 1 ? '' : 'https://huggingface.co/') + path, open:i !== 1,
    f1:41+i, r:39, p:49, far:1, ...lab, key_mix:20, key_bg:34,
    cond:{A:41+i,B:30,C:40,D:80,E:5,"E'":0}, per:{ A:per(41+i), D:per(80) },
  })),
};
const page = [
  'AAC-F1 (%) with the full audio scene as input, unless noted.',
  "A: the full audio scene. B: background audio, request as text. C: the user's speech as audio, the scene as text.",
  "D: everything as text. E: the user's speech only. E′: the request text only.",
  'an invalid or missing answer counts as wrong. ["f1", "AAC-F1", 1]',
  '<script id="page-data" type="application/json">' + JSON.stringify(data) + '</script>',
].join('\n');

test('AAC-Bench keeps the full-audio ranking apart from the labeled subset, other inputs and listening probe', () => {
  const rows = aacBenchRows(page, config);
  assert.deepEqual(rows.map(r => r.score), [41,42,43,44,45,46,47]);
  assert.equal(rows[0].setting, 'A · full audio');
  assert.equal(rows[0].params, 309);
  assert.equal(rows[0].open, true);
  assert.equal(rows[1].open, false);
  assert.equal(rows[1].params, undefined);
  assert.equal(rows[4].params, 5.6);
  assert.equal(rows[3].model, 'Step-Audio-R1.1');
  assert.equal(board.aliases[rows[3].model], 'step-audio-r1-1');
  assert.equal(board.aliases[rows[1].model], 'gemini-3-8-live');
  assert.deepEqual(rows[0].metrics, {
    recall:39, precision:49, falseAlarm:1, labeled:64, labeledRecall:62, labeledPrecision:67, labeledFalseAlarm:6,
    activeParams:15, backgroundText:30, speechText:40, textScene:80, speechOnly:5, requestText:0,
    ...per(41), ...Object.fromEntries(policy.map(k => ['text_'+k,80])), keyMix:20, keyBackground:34,
  });
});
test('AAC-Bench keeps reported precision when rounded policies differ', () => {
  const changed = page.replace('"f1":41','"f1":41.04').replace('"A":41','"A":41.04');
  assert.equal(aacBenchRows(changed, config)[0].score, 41.04);
});
for (const [what, from, to] of [
  ['sample drift', '2254','2200'], ['subset drift','523','522'], ['answer count','1065','1000'],
  ['a unit change','AAC-F1 (%)','AAC-F1 (ratio)'], ['a different primary condition','A: the full','B: the full'],
  ['a model duplicate','"name":"MiMo-V2.6-Flash"','"name":"Kimi-Audio-7B"'],
  ['a new model','"name":"Step-Audio-R1.1"','"name":"Step-Audio-R2"'],
  ['a different checkpoint','A3B-Instruct','A3B-Thinking'], ['a variant','Kimi-Audio-7B-Instruct','Kimi-Audio-7B-Base'],
  ['an open-weight contradiction','"open":false','"open":true'], ['a model size change','5.6B','6B'],
  ['a missing condition', '"B":30,',''], ['a new policy','"delivery"','"tone"'],
  ['a wrong headline','"A":41','"A":60'], ['a missing score','"f1":41','"f1":null'],
  ['a string score','"f1":41','"f1":"41"'], ['an impossible score','"key_mix":20','"key_mix":110'],
  ['a policy mismatch','"initiative":41','"initiative":8'], ['a text condition mismatch','"D":80','"D":90'],
  ['a repeated property','"f1":41','"f1":55,"f1":41'],
  ['a new human reference','Human (majority)','Human (mean)'], ['an executable expression','"p":49','"p":foo()'],
]) test('AAC-Bench rejects ' + what, () => assert.throws(() => aacBenchRows(page.replace(from,to), config), /AAC-Bench/));
for (const [i, changed] of [
  config.replace('gemini-3.8-live','gemini-3.8-live-extended-thinking'),
  config.replace('temperature: 0.0','temperature: 0.7'), config + '\napi_model: other', config + '\nthinking: true',
].entries()) test('AAC-Bench rejects a changed ' + ['API model','temperature','duplicate model','thinking setting'][i], () =>
  assert.throws(() => aacBenchRows(page, changed), /Gemini API/));
test('AAC-Bench rejects duplicate payloads', () => assert.throws(() => aacBenchRows(page + page, config), /AAC-Bench/));
