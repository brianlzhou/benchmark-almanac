import assert from 'node:assert/strict';
import test from 'node:test';
import board, { parseIvrit, ivritSnapshot } from '../../leaderboards/ivrit-ai-hebrew-asr-nine.ts';

// Synthetic measurements with the reviewed publisher labels. No remote requests or sample audio.
const labels: [string, string, string, string, string][] = [
  ['Gemini Transcribe 1', 'gemini-transcribe-1', 'gemini_engine.py', 'batch', 'commercial'],
  ['gemini-3.8-flash', 'gemini-3.8-flash', 'gemini_engine.py', 'chat-audio', 'audio-llm'],
  ['AssemblyAI STT 3.7 agent (real-time)', 'assemblyai-stt-3-7-realtime-agent', 'assemblyai_rt_engine.py', 'realtime', 'commercial'],
  ['Google Chirp 3', 'chirp_3', 'google_chirp3_engine.py', 'batch', 'commercial'],
  ['gpt-transcribe', 'gpt-transcribe', 'openai_api_engine.py', 'batch', 'commercial'],
  ['OpenAI gpt-realtime-whisper (real-time)', 'gpt-realtime-whisper', 'openai_rt_engine.py', 'realtime', 'commercial'],
  ['OpenAI gpt-live-transcribe (real-time)', 'gpt-live-transcribe', 'openai_rt_engine.py', 'realtime', 'commercial'],
  ['OpenAI Whisper large-v2', 'large-v2', 'faster_whisper_engine.py', 'batch', 'open'],
  ['OpenAI Whisper large-v3', 'large-v3', 'faster_whisper_engine.py', 'batch', 'open'],
  ['Deepgram Nova-3 (real-time)', 'nova-3', 'deepgram_rt_engine.py', 'realtime', 'commercial'],
  ['OpenAI Whisper large-v3-turbo', 'large-v3-turbo', 'faster_whisper_engine.py', 'batch', 'open'],
  ['Deepgram Nova-3', 'nova-3', 'deepgram_engine.py', 'batch', 'commercial'],
  ['OpenAI Whisper medium', 'medium', 'faster_whisper_engine.py', 'batch', 'open'],
  ['gpt-4o-transcribe', 'gpt-4o-transcribe', 'openai_api_engine.py', 'batch', 'commercial'],
  ['gpt-4o-mini-transcribe', 'gpt-4o-mini-transcribe', 'openai_api_engine.py', 'batch', 'commercial'],
  ['OpenAI Whisper small', 'small', 'faster_whisper_engine.py', 'batch', 'open'],
];
const active = ['ivrit_ai_eval_d1', 'ivrit_ai_eval_whatsapp', 'saspeech', 'fleurs_clean',
  'hebrew_speech_kan', 'common_voice_17_clean', 'hanna_numbers', 'huji_corpus', 'reversim'];
const legacy = ['common_voice_17', 'fleurs', 'hanna', 'huji_corpus_polished', 'reversim_hebrew'];
function sample() {
  const models = Array.from({ length: 57 }, (_, n) => {
    const [name, model, engine, mode, category] = labels[n] ?? ['Example ' + n, 'm' + n, 'service.py', 'batch', 'commercial'];
    const keys = n >= 51 ? active.slice(0, 5) : active;
    const audio = mode === 'chat-audio';
    const wer: Record<string, number> = Object.fromEntries(keys.map(k => [k, 0.25]));
    const ci95: Record<string, number[]> = Object.fromEntries(keys.map(k => [k, [0.2, 0.3]]));
    return { name, model, engine, mode, category, wer, ci95, prompt: audio ? 'he' : null,
      wer_mean_by_prompt: audio ? { empty: 2.1, en: 0.6, he: 0.25 } : null,
      wer_mean_over_active_sets: n < 51 ? 0.25 : null, gpu: null, archived: false, superseded: false,
      usd_per_audio_hour: 0.12, price_source: 'https://example.org/price' };
  });
  const replaces: Record<string, string | null> = { fleurs_clean: 'fleurs', common_voice_17_clean: 'common_voice_17', hanna_numbers: 'hanna' };
  const origins: Record<string, string> = {
    ivrit_ai_eval_d1: 'ivrit-ai/eval-d1', ivrit_ai_eval_whatsapp: 'ivrit-ai/eval-whatsapp', saspeech: 'upai-inc/saspeech',
    fleurs: 'google/fleurs', hebrew_speech_kan: 'imvladikon/hebrew_speech_kan', common_voice_17: 'mozilla-foundation/common_voice_17_0',
    hanna: 'MosheLm/hanna', huji_corpus: 'https://huji-corpus.huji.ac.il/audio-archive', reversim: 'https://www.reversim.com',
  };
  return { built_at: '2026-12-24T15:19:56+00:00', normalizer_sha: '8adb62f294059701', metric: 'WER (fraction, lower is better)',
    results_generated_at: '2026-12-24T10:14:39+00:00', pricing_retrieved: '2026-12-15',
    datasets: [...active, ...legacy].map(label => {
      const path = origins[replaces[label] ?? label.replace(/_(polished|hebrew)$/, '')];
      return { label, name: label, name_en: null, status: active.includes(label) ? 'active' : 'legacy', replaces: replaces[label] ?? null,
        hf_id: path.startsWith('https:') ? null : path, url: path.startsWith('https:') ? path : null };
    }),
    models };
}
const parsed = (x: ReturnType<typeof sample>) => parseIvrit(JSON.stringify(x));

test('ivrit.ai keeps only complete published means and preserves the two Nova-3 settings', () => {
  const doc = sample();
  const a = parsed(doc);
  assert.equal(a.current.length, 57);
  assert.equal(a.rows.length, 51);
  assert.equal(a.rows[0].score, 0.25);
  assert.equal(a.rows[0].metrics!.usdPerAudioHour, 0.12);
  assert.equal(a.rows[0].cost, undefined);
  assert.equal(board.aliasesOnly, true);
  assert.equal(board.aliases!['Deepgram Whisper Large'], undefined);
  assert.deepEqual(a.rows.filter(m => m.model.startsWith('Deepgram Nova-3')).map(r => r.setting).sort(), ['Batch', 'Real-time']);
  assert.ok(a.rows.some(r => r.setting === 'Audio chat · Hebrew prompt'));
  doc.models[0].wer_mean_over_active_sets = null;
  assert.throws(() => parsed(doc), /published mean/);
  doc.models[0].wer_mean_over_active_sets = 0.25;
  doc.models.at(-1)!.wer_mean_over_active_sets = 0.25;
  assert.throws(() => parsed(doc), /partial evaluation/);
});

test('ivrit.ai preserves values above 100%, ignores legacy scores and rejects a changed aggregate', () => {
  const doc = sample();
  const r = doc.models[20];
  r.wer.fleurs = 0.01;
  r.ci95.fleurs = [0, 0.02];
  r.wer.fleurs_clean = 1.25;
  r.ci95.fleurs_clean = [1.1, 1.4];
  r.wer_mean_over_active_sets = 0.3611111111111111;
  const result = parsed(doc).rows[20];
  assert.equal(result.metrics!.fleursClean, 1.25);
  assert.equal(result.score, 0.3611111111111111);
  assert.equal(result.preserveSourceNumbers, true);
  r.wer_mean_over_active_sets = 0.25;
  assert.throws(() => parsed(doc), /published mean/);
});

test('ivrit.ai rejects incomplete, inconsistent or redefined scores', () => {
  const cases: [(s: ReturnType<typeof sample>) => void, RegExp][] = [
    [s => { s.models.length = 49; }, /incomplete/],
    [s => { s.normalizer_sha = 'changed'; }, /normalizer/],
    [s => { s.datasets[3].label = 'fleurs'; }, /dataset scope/],
    [s => { s.datasets[3].replaces = null; }, /variant/],
    [s => { s.datasets[3].hf_id = 'wrong'; }, /origin/],
    [s => { s.results_generated_at = '2026-12-23T00:00:00Z'; }, /dates/],
    [s => { s.pricing_retrieved = '2026-12-32'; }, /dates/],
    [s => { s.models[0].price_source = 'file:///rate'; }, /price/],
    [s => { s.models[0].engine = 'other.py'; }, /identity/],
    [s => { s.models[1].name = s.models[0].name; }, /duplicate/],
    [s => { s.models[0].archived = true; }, /earlier models/],
    [s => { s.models[0].superseded = true; }, /earlier models/],
    [s => { s.models[0].ci95.fleurs_clean = [0.26, 0.3]; }, /interval/],
    [s => { s.models[0].wer.fleurs_clean = -1; }, /invalid WER/],
    [s => { delete s.models[0].ci95.fleurs_clean; }, /coverage/],
    [s => { s.models[0].usd_per_audio_hour = -1; }, /price/],
    [s => { s.models.find(m => m.prompt)!.prompt = 'en'; }, /prompt/],
  ];
  for (const [change, why] of cases) {
    const doc = sample(); change(doc);
    assert.throws(() => parsed(doc), why);
  }
  assert.throws(() => ivritSnapshot(JSON.stringify(sample()), '<html/>', () => undefined, '2026-12-25'), /missing page/);
});

test('ivrit.ai admits new participants and revised values without inferring their identities', () => {
  const doc = sample();
  const incoming = { ...structuredClone(doc.models[0]), model: 'new-v1', name: 'New model', engine: 'example.py' };
  doc.models.unshift(incoming);
  assert.equal(parsed(doc).rows.length, 52);
  assert.equal(board.aliases![incoming.name], undefined);
  incoming.wer.saspeech = 0.125;
  incoming.ci95.saspeech = [0.1, 0.15];
  incoming.wer_mean_over_active_sets = 0.2361111111111111;
  const rows = parsed(doc).rows;
  assert.equal(rows[0].score, incoming.wer_mean_over_active_sets);
  assert.equal(rows[0].metrics!.saspeech, 0.125);
  assert.equal(rows[1].metrics!.saspeech, 0.25);
  doc.models.reverse();
  assert.deepEqual(parsed(doc).rows.at(-1), rows[0]);
});
