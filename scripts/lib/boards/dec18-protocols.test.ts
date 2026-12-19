import assert from 'node:assert/strict';
import { test } from 'node:test';
import coraal from '../../leaderboards/coraal.ts';
import spgi from '../../leaderboards/spgispeech.ts';
import omni from '../../leaderboards/omnicompass-vl.ts';

const odesa = 'SperoAI/odesa-1-pro';
const label = (name: string, ensemble = false) =>
  '<a href="https://huggingface.co/' + name + '">' + name + '</a>' +
  (ensemble ? '<i title="Open weights"></i><i title="Ensemble: combines multiple models"></i>' : '');

test('Open ASR keeps the two Odesa runs separate in each corpus', async t => {
  const short = {
    headers: ['model', 'Average WER', 'SPGISpeech', 'RTFx'],
    data: [odesa, 'kiefer/sophea-asr-k2', 'AISpeech/aispeech-ASR-pro-1212-hf', 'ishiki-labs/ishiki-asr-1.0',
      ...Array.from({length: 85}, (_, i) => 'entry-' + i)]
      .map((name, i) => [label(name, i < 4), 8, 1.72, i === 1 ? null : 46.02]),
  };
  const long = {
    headers: ['model', 'Average WER', 'CORAAL', 'Earnings21', 'Earnings22'],
    data: Array.from({length: 19}, (_, i) => [label(i ? 'entry-' + i : odesa, !i), 9, 12.28, 6, 7]),
  };
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    components: [short, long].map(value => ({type: 'dataframe', props: {value}})),
  }));
  const s = await spgi.fetch(), c = await coraal.fetch();
  assert.equal(s.length, 90);
  assert.equal(c.length, 20);
  assert.equal(s.find(r => r.model === odesa)?.score, 1.81);
  assert.equal(s.find(r => r.model === odesa)?.metrics?.rtfx, undefined);
  assert.equal(s.find(r => r.model === odesa + ' (ensemble)')?.score, 1.72);
  assert.equal(s.find(r => r.model === odesa + ' (ensemble)')?.metrics?.rtfx, 46.02);
  assert.equal(s[1].metrics, undefined);
  assert.equal(s[3].model, 'ishiki-labs/ishiki-asr-1.0');
  assert.equal(c.find(r => r.model === odesa)?.score, 12.36);
  assert.equal(c.find(r => r.model === odesa + ' (ensemble)')?.score, 12.28);
  short.data[0][0] = long.data[0][0] = label(odesa);
  await assert.rejects(spgi.fetch(), /submission identity/);
  await assert.rejects(coraal.fetch(), /identities/);
  short.data[0][0] = label(odesa, true);
  short.data[0][3] = '';
  await assert.rejects(spgi.fetch(), /transcription speed/);
  short.data[0][3] = 46.02;
  short.data.push(short.data[0]);
  await assert.rejects(spgi.fetch(), /submission identity/);
});

test('OmniCompass keeps prompt scores and checks the eligible population of the agentic run', async t => {
  const denominators = Object.fromEntries(['tg', 'sg', 'qa'].flatMap(k => ['text', 'image', 'cs'].map(v => [k + '_' + v, 820])));
  const coverage = {eligible: 4920, expected: 4920, unresolved: 0, denominators,
    empty_responses_scored_zero: 46, unparseable_responses_scored_zero: 2, refusals_excluded: 0};
  const row = {model: 'GPT-6.3-Astra', type: 'proprietary', input_mode: 'agentic', configuration: 'agentic',
    frames: null, coverage, overall_cs: 67.3, overall_text: 71.1, overall_image: 72, tg_cs: 50, sg_cs: 68.9, qa_cs: 83.2};
  const others = Array.from({length: 62}, (_, i) => ({model: 'entry-' + i, frames: 64, overall_cs: i}));
  let entry: object = row;
  t.mock.method(globalThis, 'fetch', async () => Response.json({VL: [entry, ...others]}));
  const first = (await omni.fetch())[0];
  assert.equal(first.setting, 'agentic');
  assert.equal(first.score, 67.3);
  assert.deepEqual(first.metrics, {tgCs: 50, sgCs: 68.9, qaCs: 83.2, overallText: 71.1, overallImage: 72,
    eligible: 4920, expected: 4920, emptyZero: 46, unparseableZero: 2, excludedRefusals: 0, unresolved: 0});
  for (const diff of [{eligible: 4919}, {unresolved: 1}, {refusals_excluded: 1}, {empty_responses_scored_zero: -1},
    {denominators: {...denominators, qa_image: 819}}]) {
    entry = {...row, coverage: {...coverage, ...diff}};
    await assert.rejects(omni.fetch(), /agentic coverage/);
  }
  entry = {...row, frames: 32};
  await assert.rejects(omni.fetch(), /agentic coverage/);
  entry = row;
  others.push(others[0]);
  await assert.rejects(omni.fetch(), /Duplicate/);
});
