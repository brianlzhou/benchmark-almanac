import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eqArenaRows, readEqArena } from './eq-arena.ts';

type Model = Parameters<typeof eqArenaRows>[2][number];
type Result = Parameters<typeof eqArenaRows>[3][number];

const models: Model[] = [
  { id: 'gpt-realtime', name: 'GPT-Live-1', provider: 'OpenAI' },
  { id: 'gemini-live', name: 'Gemini 3.8 Live', provider: 'Google' },
  { id: 'gemini-4-live', name: 'Gemini 4 Live', provider: 'Google' },
  { id: 'gemini-live-1', name: 'Gemini Live 1', provider: 'Google', details: [
    { label: 'Model ID', value: 'gemini-live-1' },
    { label: 'Access', value: 'Google Live API (BidiGenerateContent WebSocket)' },
    { label: 'Thinking', value: 'minimal' },
  ] },
  { id: 'gemini-live-duplex-1', name: 'Gemini Live Duplex 1', provider: 'Google', details: [
    { label: 'Model ID', value: 'gemini-live-duplex-1' },
    { label: 'Access', value: 'Google Live Interactions API (v1beta full-duplex WebSocket)' },
    { label: 'Voice', value: 'Fola' },
    { label: 'Thinking', value: 'low' },
  ] },
  { id: 'gpt-live-1-1', name: 'GPT-Live-1.1', provider: 'OpenAI' },
  { id: 'grok-voice', name: 'Grok Voice 3.0', provider: 'xAI' },
  { id: 'nemotron', name: 'Nemotron VoiceChat 11B', provider: 'NVIDIA', openWeights: true },
  { id: 'phonic-1.1', name: 'Phonic 1.1', provider: 'Phonic' },
  { id: 'raon-speechchat-9b', name: 'Raon SpeechChat 9B', provider: 'KRAFTON', openWeights: true },
  { id: 'personaplex', name: 'PersonaPlex-7B', provider: 'NVIDIA', openWeights: true },
  { id: 'stepaudio', name: 'StepAudio 3 Realtime', provider: 'StepFun' },
  { id: 'qwen-audio-3.1-realtime-plus', name: 'Qwen Audio 3.1 Realtime Plus', provider: 'Alibaba' },
  { id: 'elevenlabs-harper-2.0', name: 'ElevenLabs Agents', provider: 'ElevenLabs' },
  { id: 'haru', name: 'Haru-4B', provider: 'Higurashi AI', openWeights: true },
  { id: 'haru-122b-a10b-preview', name: 'Haru-122B-A10B-Preview', provider: 'Higurashi AI', openWeights: true },
  { id: 'gpt-live-1-2', name: 'GPT-Live-1.2', provider: 'OpenAI', version: '1.2', details: [
    { label: 'Model ID', value: 'gpt-live-1.2' },
    { label: 'Backend LLM', value: 'gpt-5.6-terra' },
    { label: 'Reasoning effort', value: 'low' },
    { label: 'Voice', value: 'marin' },
  ] },
  { id: 'muse-realtime-voice-1.0', name: 'Muse Realtime Voice 1.0', provider: 'Meta', version: '1.0', details: [
    { label: 'Model ID', value: 'muse-realtime-voice-1.0' },
    { label: 'Access', value: 'Meta Realtime Voice API (WebSocket)' },
    { label: 'Voice', value: 'jade' },
  ] },
];

// Deliberately distinct synthetic scores. The app removes an older model
// only when that board also contains the specific replacement.
function resistance(): Result {
  const scores = models.map((m, i) => ({ modelId: m.id, overall: i + 10 }));
  const labels = ['Spotted pushback', 'Constructive persistence', 'Follow-up questions',
    'Offered a new angle', 'Addressed the concern'];
  return {
    id: 'resistance-bench', categoryId: 'handling-pushback', title: 'Example', version: '2.0',
    scoreLabel: 'Pushback delivery', scoreUnit: '%', sampleSize: 87, scores, distribution: [],
    extraMetrics: labels.map((label, i) => ({ label,
      values: Object.fromEntries(scores.map(r => [r.modelId, r.overall + i])) })),
  };
}
const parse = (b: Result, m = models) => eqArenaRows(b.id, [{ id: b.categoryId }], m, [b]);

test('EQ Arena distinguishes the new Gemini models while keeping the earlier pair where published', () => {
  const b = resistance();
  const rows = parse(b);
  assert.equal(rows.length, 16);
  assert.deepEqual(rows.map(r => r.model), models.slice(2).map(m => m.name));
  assert.deepEqual(rows.slice(0, 3).map(r => [r.score, r.metrics?.extra5]), [[12, 16], [13, 17], [14, 18]]);
  assert.deepEqual(rows.slice(0, 3).map(r => r.setting), [undefined, 'minimal thinking', 'low thinking, Fola voice']);
  const system = rows.find(r => r.model === 'ElevenLabs Agents')!;
  assert.deepEqual([system.harness, system.agentOrg], ['Harper 2.0', 'ElevenLabs']);
  const pair = parse({
    id: 'customer-care-task-completion', categoryId: 'task-completion', title: 'Example', version: '1.0',
    scoreLabel: 'Task Completion', scoreUnit: '%', sampleSize: 444, distribution: [],
    scores: [{ modelId: 'gpt-realtime', overall: 25 }, { modelId: 'gemini-live', overall: 50 }],
    modelNotes: { 'gpt-realtime': '25.0% (111/444)', 'gemini-live': '50.0% (222/444)' },
  });
  assert.deepEqual(pair.map(r => [r.model, r.metrics?.positiveCalls]), [['GPT-Live-1', 111], ['Gemini 3.8 Live', 222]]);
});

test('EQ Arena retains both newer GPT versions and checks the two new voice configurations', () => {
  const b = resistance(), rows = parse(b);
  assert.equal(rows.find(r => r.model === 'GPT-Live-1.1')?.score, 15);
  assert.deepEqual(rows.slice(-2).map(r => [r.model, r.setting, r.score, r.metrics?.extra5]), [
    ['GPT-Live-1.2', 'gpt-5.6-terra backend, low reasoning, marin voice', 26, 30],
    ['Muse Realtime Voice 1.0', 'jade voice', 27, 31],
  ]);
  for (const index of [16, 17]) {
    const m = models[index], details = m.details!;
    assert.throws(() => parse({ ...b, scores: b.scores.filter(r => r.modelId !== m.id) }), /Missing EQ Arena/);
    assert.throws(() => parse(b, models.with(index, { ...m, provider: 'Other' })), /model identity/);
    assert.throws(() => parse(b, models.with(index, { ...m, version: 'next' })), /voice settings/);
    for (const changed of [[], details.slice(1), [...details, details[0]],
      ...details.map((entry, i) => details.with(i, { ...entry, value: 'changed' }))]) {
      assert.throws(() => parse(b, models.with(index, { ...m, details: changed })), /voice settings/);
    }
  }
  assert.throws(() => parse({ ...b, scores: [...b.scores, { modelId: 'future', overall: 50 }] }), /Missing EQ Arena/);
});

test('EQ Arena rejects missing or substituted models, duplicates and changed measures', () => {
  const b = resistance();
  for (const index of [2, 3, 4, 5]) {
    assert.throws(() => parse({ ...b, scores: b.scores.filter((_, i) => i !== index) }), /Missing EQ Arena/);
  }
  assert.throws(() => parse({ ...b, scores: [...b.scores, b.scores[3]] }), /Duplicate model/);
  assert.throws(() => parse(b, models.with(4, { ...models[4], provider: 'Other' })), /model identity/);
  for (const index of [3, 4]) {
    const model = models[index];
    for (const label of ['Model ID', 'Thinking', ...(index === 4 ? ['Voice'] : [])]) {
      const details = model.details!.map(d => d.label === label ? { ...d, value: 'changed' } : d);
      assert.throws(() => parse(b, models.with(index, { ...model, details })), /Gemini settings/);
    }
    assert.throws(() => parse(b, models.with(index, { ...model, details: [] })), /Gemini settings/);
  }
  assert.throws(() => parse({ ...b, scoreUnit: 'points' }), /board and metric/);
  assert.throws(() => parse({ ...b, version: '2.1' }), /board and metric/);
  assert.throws(() => parse({ ...b, lowerIsBetter: true }), /board and metric/);
  assert.throws(() => parse({ ...b, sampleSize: 0 }), /board and metric/);
  delete b.extraMetrics![0].values['gemini-live-1'];
  assert.throws(() => parse(b), /Invalid value/);
});

test('EQ Arena rejects hidden categories, ambiguous results and unreviewed application code', async t => {
  const b = resistance();
  const category = { id: b.categoryId };
  assert.throws(() => eqArenaRows(b.id, [{ ...category, hidden: true }], models, [b]), /board and metric/);
  assert.throws(() => eqArenaRows(b.id, [category], models, [b, { ...b, id: 'new' }]), /board and metric/);
  const origin = 'https://eqarena.ai';
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async url => new Response(String(url) === origin
    ? '<script src="/assets/index-test.js"></script>' : 'const Rf=[{id:"new"}]');
  await assert.rejects(readEqArena(origin, b.id), /Review visibility rules or scoring/);
  await assert.rejects(readEqArena('https://example.com', b.id), /Invalid EQ Arena host/);
});
