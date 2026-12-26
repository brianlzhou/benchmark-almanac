// Keep this version separate from the five-set ivrit.ai Space. An error rate can exceed 100%.
// The JSON publishes all-set means and intervals. The page adds one pooled Elo value per
// model, two within-mode rankings and per-set timing summaries. Never execute the page or read individual transcripts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchText } from '../lib/util.ts';

const id = 'ivrit-ai-hebrew-asr-nine';
const url = 'https://leaderboard.ivrit.ai/en/';
const feed = 'https://leaderboard.ivrit.ai/leaderboard.json';
const sets = [
  ['ivrit_ai_eval_d1', 'evalD1', 'eval-d1', 'ivrit_ai_eval_d1'],
  ['ivrit_ai_eval_whatsapp', 'evalWhatsapp', 'eval-whatsapp', 'ivrit_ai_eval_whatsapp'],
  ['saspeech', 'saspeech', 'SASpeech', 'saspeech'],
  ['fleurs_clean', 'fleursClean', 'FLEURS, filtered', 'fleurs'],
  ['hebrew_speech_kan', 'kan', 'Kan', 'hebrew_speech_kan'],
  ['common_voice_17_clean', 'commonVoiceClean', 'Common Voice 17, filtered', 'common_voice_17'],
  ['hanna_numbers', 'hannaNumbers', 'Hanna and Yosef', 'hanna'],
  ['huji_corpus', 'huji', 'HUJI Corpus of Spoken Hebrew', 'huji_corpus'],
  ['reversim', 'reversim', 'Reversim', 'reversim'],
] as const;
const active: string[] = sets.map(s => s[0]);
const inactive = ['common_voice_17', 'fleurs', 'hanna', 'huji_corpus_polished', 'reversim_hebrew'];
// The corresponding results/by-set/<label>.json exports give the clip counts.
// Recheck the counts in the rendered table before reusing them on a new edition.
const scope: Record<string, [string, number]> = {
  ivrit_ai_eval_d1: ['ivrit-ai/eval-d1', 17],
  ivrit_ai_eval_whatsapp: ['ivrit-ai/eval-whatsapp', 54],
  saspeech: ['upai-inc/saspeech', 2986],
  fleurs_clean: ['google/fleurs', 500], fleurs: ['google/fleurs', 792],
  hebrew_speech_kan: ['imvladikon/hebrew_speech_kan', 2000],
  common_voice_17_clean: ['mozilla-foundation/common_voice_17_0', 186],
  common_voice_17: ['mozilla-foundation/common_voice_17_0', 260],
  hanna_numbers: ['MosheLm/hanna', 151], hanna: ['MosheLm/hanna', 151],
  huji_corpus: ['https://huji-corpus.huji.ac.il/audio-archive', 30],
  huji_corpus_polished: ['https://huji-corpus.huji.ac.il/audio-archive', 30],
  reversim: ['https://www.reversim.com', 24], reversim_hebrew: ['https://www.reversim.com', 24],
};
type Pair = [number, number];
type Gpu = { gpu: string; precision: string; rtf: number; batch_size: number; peak_gpu_memory_mb: number;
  model_load_time_s: number; audio_s: number; n_datasets: number };
type Entry = {
  model: string; name: string; engine: string; category: string; mode: string;
  superseded: boolean; archived: boolean; prompt: string | null; wer_mean_by_prompt: Record<string, number> | null;
  wer: Record<string, number>; ci95: Record<string, Pair>; wer_mean_over_active_sets: number | null;
  usd_per_audio_hour: number | null; price_source: string | null; gpu: Gpu | null;
};
type Feed = {
  built_at: string; metric: string; normalizer_sha: string; pricing_retrieved: string; results_generated_at: string;
  datasets: { label: string; status: string; replaces: string | null; hf_id: string | null; url: string | null; name_en: string | null; name: string }[]; models: Entry[];
};
type Page = {
  columns: { label: string; name: string }[];
  rows: { name: string; mode: string; category: string; avg: number | null; elo: number;
    wer: Record<string, number>; usd_per_hour: number | null;
    timing: Record<string, { first_final: number | null; finalize: number | null }> }[];
};
type Resolve = (name: string) => string | undefined;

// Only complete, reviewed identities may receive catalog credit. A provider's own Whisper
// implementation or a fine-tune with the same basename is a different participant.
const identities: Record<string, [string, string, string, string]> = {
  'Gemini Transcribe 1': ['gemini-transcribe-1', 'gemini-transcribe-1', 'gemini_engine.py', 'batch'],
  'gemini-3.8-flash': ['gemini-3-8-flash', 'gemini-3.8-flash', 'gemini_engine.py', 'chat-audio'],
  'AssemblyAI STT 3.7 agent (real-time)': ['assemblyai-stt-3-7-realtime-agent', 'assemblyai-stt-3-7-realtime-agent', 'assemblyai_rt_engine.py', 'realtime'],
  'Google Chirp 3': ['google-chirp-3', 'chirp_3', 'google_chirp3_engine.py', 'batch'],
  'gpt-transcribe': ['gpt-transcribe', 'gpt-transcribe', 'openai_api_engine.py', 'batch'],
  'OpenAI gpt-realtime-whisper (real-time)': ['gpt-realtime-whisper', 'gpt-realtime-whisper', 'openai_rt_engine.py', 'realtime'],
  'OpenAI gpt-live-transcribe (real-time)': ['gpt-live-transcribe', 'gpt-live-transcribe', 'openai_rt_engine.py', 'realtime'],
  'OpenAI Whisper large-v2': ['whisper-large-v2', 'large-v2', 'faster_whisper_engine.py', 'batch'],
  'OpenAI Whisper large-v3': ['whisper-large-v3', 'large-v3', 'faster_whisper_engine.py', 'batch'],
  'OpenAI Whisper large-v3-turbo': ['whisper-large-v3-turbo', 'large-v3-turbo', 'faster_whisper_engine.py', 'batch'],
  'OpenAI Whisper medium': ['whisper-medium', 'medium', 'faster_whisper_engine.py', 'batch'],
  'OpenAI Whisper small': ['whisper-small', 'small', 'faster_whisper_engine.py', 'batch'],
  'Deepgram Nova-3': ['deepgram-nova-3', 'nova-3', 'deepgram_engine.py', 'batch'],
  'Deepgram Nova-3 (real-time)': ['deepgram-nova-3', 'nova-3', 'deepgram_rt_engine.py', 'realtime'],
  'gpt-4o-transcribe': ['gpt-4o-transcribe', 'gpt-4o-transcribe', 'openai_api_engine.py', 'batch'],
  'gpt-4o-mini-transcribe': ['gpt-4o-mini-transcribe', 'gpt-4o-mini-transcribe', 'openai_api_engine.py', 'batch'],
};
const aliases = Object.fromEntries(Object.entries(identities).map(([label, [key]]) => [label, key]));
function check(value: unknown, why: string): asserts value {
  if (!value) throw new Error('ivrit.ai: ' + why);
}
const nonnegative = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const text = (s: unknown) => typeof s === 'string' && !!s && s.trim() === s;
const same = (a: string[], b: string[]) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const day = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const modeOf = (r: Entry) => r.mode === 'realtime' ? 'Real-time' : r.mode === 'batch' ? 'Batch'
  : 'Audio chat · ' + (r.prompt === 'he' ? 'Hebrew prompt' : r.prompt === 'en' ? 'English prompt' : 'no prompt');

export function parseIvrit(input: string) {
  const doc = JSON.parse(input) as Feed;
  check(doc.metric === 'WER (fraction, lower is better)' && doc.normalizer_sha === '8adb62f294059701', 'metric or normalizer changed');
  check(day(doc.pricing_retrieved) && [doc.built_at, doc.results_generated_at].every(d =>
    typeof d === 'string' && day(d.slice(0, 10)) && /^\d{4}-\d\d-\d\dT/.test(d) && Number.isFinite(Date.parse(d))) &&
    doc.pricing_retrieved <= doc.built_at.slice(0, 10) && Date.parse(doc.results_generated_at) <= Date.parse(doc.built_at) &&
    Date.parse(doc.results_generated_at) >= Date.parse('2026-12-24T10:14:39Z'), 'invalid dates');
  check(same(Object.keys(doc), ['built_at', 'results_generated_at', 'metric', 'normalizer_sha', 'pricing_retrieved',
    'datasets', 'models']), 'feed fields changed');
  check(Array.isArray(doc.datasets) && doc.datasets.length === 14 &&
    same(doc.datasets.filter(d => d.status === 'active').map(d => d.label), active) &&
    same(doc.datasets.filter(d => d.status === 'legacy').map(d => d.label), inactive), 'dataset scope changed');
  for (const [label, , , timing] of sets) {
    check(doc.datasets.find(d => d.label === label)?.replaces === (label === timing ? null : timing), 'dataset variant changed');
  }
  for (const d of doc.datasets) {
    const origin = scope[d.label][0];
    check(d.hf_id === (origin.startsWith('https:') ? null : origin) &&
      d.url === (origin.startsWith('https:') ? origin : null) && text(d.name_en ?? d.name), 'dataset origin changed');
  }
  check(Array.isArray(doc.models), 'missing models');
  const current: Entry[] = [], rows: LeaderboardRow[] = [];
  const names = new Set<string>(), runs = new Set<string>();
  for (const r of doc.models) {
    check(typeof r.archived === 'boolean' && typeof r.superseded === 'boolean', 'unknown lifecycle');
    const retired = r.archived || r.superseded;
    check(!(r.archived && r.superseded), 'ambiguous lifecycle');
    check([r.name, r.model, r.engine].every(text) && ['batch', 'realtime', 'chat-audio'].includes(r.mode) &&
      ['commercial', 'open', 'audio-llm'].includes(r.category), 'unknown configuration');
    const key = JSON.stringify([r.engine, r.model, r.mode]);
    check(!names.has(r.name) && !runs.has(key), 'duplicate label or run');
    names.add(r.name); runs.add(key);
    const alias = Object.hasOwn(identities, r.name) ? identities[r.name] : undefined;
    if (alias) {
      const expected = alias[2] === 'faster_whisper_engine.py' ? 'open' : alias[3] === 'chat-audio' ? 'audio-llm' : 'commercial';
      check(alias[1] === r.model && alias[2] === r.engine && alias[3] === r.mode && expected === r.category, 'identity drift for ' + r.name);
    }
    check(same(Object.keys(r), ['name', 'model', 'engine', 'category', 'mode', 'archived', 'superseded',
      'prompt', 'wer_mean_by_prompt', 'wer_mean_over_active_sets', 'wer', 'ci95', 'usd_per_audio_hour', 'price_source', 'gpu']),
      'model fields changed');
    const measured = Object.keys(r.wer);
    check(same(measured, Object.keys(r.ci95)) && measured.some(k => active.includes(k)), 'WER or interval coverage');
    for (const k of measured) {
      const bounds = r.ci95[k], v = r.wer[k];
      check((active.includes(k) || inactive.includes(k)) && nonnegative(v) && v <= 5 && Array.isArray(bounds) &&
        bounds.length === 2 && bounds.every(nonnegative) && bounds[0] <= v && v <= bounds[1], 'invalid WER or interval');
    }
    check(r.usd_per_audio_hour === null ? r.price_source === null :
      nonnegative(r.usd_per_audio_hour) && typeof r.price_source === 'string' && URL.canParse(r.price_source) &&
        new URL(r.price_source).protocol === 'https:' && !new URL(r.price_source).username && !new URL(r.price_source).password, 'invalid audio price');
    const full = active.every(k => Object.hasOwn(r.wer, k));
    const mean = r.wer_mean_over_active_sets;
    if (r.mode === 'chat-audio') {
      const means = r.wer_mean_by_prompt;
      check(r.category === 'audio-llm' && means && r.prompt && Object.hasOwn(means, r.prompt) &&
        Object.values(means).every(nonnegative) && Object.keys(means).every(x => ['empty', 'en', 'he'].includes(x)) &&
        means[r.prompt] === Math.min(...Object.values(means)), 'prompt mismatch');
      const keys = active.filter(k => Object.hasOwn(r.wer, k));
      const selection = keys.reduce((sum, k) => sum + r.wer[k], 0) / keys.length;
      check(Math.abs(selection - means[r.prompt]) <= 1e-14, 'wrong selected prompt scope');
      if (full) check(Object.keys(means).length === 3 && means[r.prompt] === mean, 'incomplete prompt comparison');
    } else check(r.prompt === null && r.wer_mean_by_prompt === null && r.category !== 'audio-llm', 'unexpected prompt');
    if (retired) {
      check(mean === null && r.usd_per_audio_hour === null && r.gpu === null && r.wer_mean_by_prompt === null,
        'review new fields on earlier models');
      continue;
    }
    current.push(r);
    if (!full) {
      check(mean === null, 'mean on a partial evaluation');
      continue;
    }
    // The check never supplies an average. Read the publisher's full precision mean.
    const total = active.reduce((sum, k) => sum + r.wer[k], 0);
    check(nonnegative(mean) && Math.abs(total / 9 - mean) <= 1e-14, 'missing or inconsistent published mean');
    const metrics = Object.fromEntries(sets.map(([k, field]) => [field, r.wer[k]]));
    if (r.usd_per_audio_hour !== null) metrics.usdPerAudioHour = r.usd_per_audio_hour;
    rows.push({ model: r.name, setting: modeOf(r), score: mean, metrics, preserveSourceNumbers: true,
      ...(r.category === 'open' ? { open: true } : {}) });
  }
  check(current.length >= 57 && rows.length >= 51, 'incomplete snapshot');
  check(Object.keys(aliases).every(name => rows.some(r => r.model === name)), 'reviewed model missing');
  return { doc, current, rows };
}

function col(name: string, unit: string, definition: string, better: 'lower' | 'higher' | null = null): MeasureColumn {
  return { name, unit, definition, kind: better ? 'score' : 'stat', better };
}
function timingName(name: string) {
  return name.replace(/ \((?:real-time|streaming)\)$/, '').replace(' (real-time, Hebrew hint)', ' (Hebrew hint)');
}
function decode(s: string) {
  return s.replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&quot;', '"').trim();
}

export function ivritSnapshot(raw: string, html: string, resolve: Resolve, retrieved: string) {
  const { current, doc, rows } = parseIvrit(raw);
  const blocks = [...html.matchAll(/<script type="application\/json" id="lb-data">([\s\S]*?)<\/script>/g)];
  check(day(retrieved) && blocks.length === 1, 'missing page data or retrieval date');
  check(retrieved >= doc.built_at.slice(0, 10), 'retrieved before publication');
  const page = JSON.parse(blocks[0][1]) as Page;
  check(same(page.columns.map(c => c.label), active) && same(page.rows.map(r => r.name), current.map(r => r.name)),
    'different editions on page and in feed');
  const web = new Map(page.rows.map(r => [r.name, r]));
  const tables: MeasureTable[] = [];
  const entry = (r: Entry, values: (number | null)[]): MeasureRow => {
    const model = Object.hasOwn(aliases, r.name) ? aliases[r.name] : undefined;
    check(resolve(r.name) === model, 'model registry mismatch for ' + r.name);
    return { label: r.name, ...(model ? { model } : {}), setting: modeOf(r), values };
  };
  function add(key: string, title: string, source: string, locator: string, condition: string,
    columns: MeasureColumn[], records: MeasureRow[], displayDecimals?: number) {
    check(records.length > 0, 'empty ' + key);
    tables.push({ key, title, source, locator, condition, columns, rows: records, retrieved,
      ...(displayDecimals === undefined ? {} : { displayDecimals }) });
  }
  for (const r of current) {
    const w = web.get(r.name)!;
    const expected = active.filter(k => Object.hasOwn(r.wer, k));
    check(w.mode === (r.mode === 'chat-audio' ? 'batch' : r.mode) && w.category === r.category &&
      w.avg === r.wer_mean_over_active_sets && w.usd_per_hour === r.usd_per_audio_hour &&
      same(Object.keys(w.wer), expected) && expected.every(k => w.wer[k] === r.wer[k]) &&
      Number.isFinite(w.elo), 'page and feed disagree for ' + r.name);
    check(same(Object.keys(w), ['name', 'mode', 'category', 'avg', 'elo', 'wer', 'usd_per_hour', 'timing']),
      'page fields changed');
    check(Object.keys(w.timing).every(k => r.mode === 'realtime' &&
      sets.some(([a, , , b]) => k === b && Object.hasOwn(r.wer, a))), 'timing scope changed');
  }

  // The visible table also includes three discontinued models omitted from the Elo data.
  const visible = html.match(/<table id="lb">([\s\S]*?)<\/table>/)?.[1];
  const shown = doc.models.filter(r => !r.archived);
  const pending = new Map(shown.map(r => [r.model + ' · ' + r.engine, r]));
  check(pending.size === shown.length, 'ambiguous visible runs');
  const headings = [...(visible ?? '').matchAll(/<button type="button" title="([^"]+)">([^<]+)<\/button>/g)];
  check(visible && headings.length === 10 && headings[9][2] === '$/audio hour' &&
    page.columns.every(({ label, name }, i) => label === active[i] && name === sets[i][2] &&
      headings[i][1] === scope[label][0] && headings[i][2] === name), 'visible columns changed');
  for (const [, attrs, tr] of visible.matchAll(/<tr (data-cat=[^>]*)>([\s\S]*?)<\/tr>/g)) {
    const key = decode(tr.match(/<th scope="row" class="name" title="([^"]+)"/)?.[1] ?? '');
    const r = pending.get(key);
    check(r && pending.delete(key) && attrs.includes('data-cat="' + r.category + '"') &&
      attrs.includes('data-mode="' + (r.mode === 'chat-audio' ? 'batch' : r.mode) + '"') && attrs.includes('data-gone="1"') === r.superseded, 'visible identity changed');
    const cells = [...tr.matchAll(/<td [^>]*data-v="([^"]*)"([^>]*)>/g)];
    const expected = [r.wer_mean_over_active_sets, ...active.map(k => r.wer[k] ?? null), r.usd_per_audio_hour];
    check(cells.length === expected.length && cells.every(([, v], j) => expected[j] === null ? v === '' :
      /^\d+\.\d{6}$/.test(v) && Math.abs(Number(v) - expected[j]!) <= 5.000001e-7), 'visible values disagree');
    for (const [i, k] of active.entries()) {
      if (!Object.hasOwn(r.wer, k)) continue;
      const title = cells[i + 1][2].match(/title="95% confidence interval: ([\d.]+)–([\d.]+) · (\d+) clips"/);
      check(title && Number(title[3]) === scope[k][1] &&
        r.ci95[k].every((v, j) => Math.abs(v * 100 - Number(title[j + 1])) <= 0.05000001), 'visible interval or clip count changed');
    }
  }
  check(pending.size === 0, 'missing visible models');
  check(html.includes('The mean is a plain average of the error rates on the 9 test sets') &&
    html.includes('each set has the same weight') && html.includes('Times in seconds.') &&
    html.includes('Prices in US dollars per hour of audio'), 'method or units changed');

  // Current sets, alternate scorings and earlier models are separate. Earlier variants
  // in this file are not the five-set edition of the old Hugging Face Space.
  function errors(label: string, retired: boolean) {
    const d = doc.datasets.find(x => x.label === label)!;
    const alt = d.status === 'legacy';
    const name = d.name_en ?? d.name;
    const rows = (retired ? doc.models.filter(r => r.archived || r.superseded) : current)
      .filter(r => Object.hasOwn(r.wer, label));
    const prefix = retired ? 'earlier-models-' : alt ? 'alternate-' : 'wer-';
    const title = (retired ? 'Earlier models · ' : alt ? 'Alternate scoring · ' : '') + name + ' · Word error rate';
    const condition = retired ? 'Only archived or superseded models. These observations contribute to no ranking.'
      : alt ? 'This alternative uses the same source recordings. The publisher excludes it from the nine-set mean.'
        : 'Each value counts errors per reference word. Some models lack a nine-set mean.';
    add(prefix + label.replaceAll('_', '-'), title, feed, 'models[].wer and ci95 · ' + label,
      condition + ' The 95% confidence intervals use bootstrap samples of clips.',
      [col('WER', 'errors/word', 'Substitutions, deletions and insertions per reference word.', retired || alt ? null : 'lower'),
        col('Lower 95% bound', 'errors/word', 'Lower confidence limit for this test set.'),
        col('Upper 95% bound', 'errors/word', 'Upper confidence limit for this test set.')],
      rows.map(r => {
        const values = [r.wer[label], ...r.ci95[label]];
        if (!retired) return entry(r, values);
        return { label: r.name, setting: (r.archived ? 'Archived' : 'Superseded') + ' · ' + modeOf(r), values };
      }), 4);
    if (!retired && !alt) {
      const table = tables.at(-1)!;
      table.condition += ' The test set has ' + scope[label][1] + ' clips.';
      if (label === 'saspeech' && html.includes('Deepgram Nova-3 added vowel marks')) table.note = 'The publisher reports spacing and spelling errors for Deepgram Nova-3 in batch mode.';
      if (label === 'hanna_numbers' && html.includes('ElevenLabs Scribe v3 repeated the word')) table.note = 'The publisher traces many insertions by ElevenLabs Scribe v3 to a repeated word in clip 61.';
    }
  }
  for (const label of active) errors(label, false);
  // site/build.py: chart_data fits a single Elo rating. render_ranking fits two
  // separate groups, but publishes only the position in each group.
  add('elo-chart', 'Elo across all current models', url + '#chart', 'Page data · lb-data.rows[].elo',
    'The chart orders recorded and real-time models together. The publisher compares pairs on shared test sets. Ties count as half a win.',
    [col('Elo', 'Elo', 'The chart’s pooled Bradley–Terry rating.', 'higher'),
      col('Sets', 'count', 'Active test sets with a result for this entry.')],
    current.map(r => entry(r, [web.get(r.name)!.elo, Object.keys(web.get(r.name)!.wer).length])), 1);
  const groups = html.split('<div class="rk"><h3>');
  check(groups.length === 3, 'ranking sections changed');
  for (const live of [false, true]) {
    const label = live ? 'Real-time transcription' : 'Recorded audio';
    const group = groups[live ? 2 : 1];
    const pending = new Map(current.filter(r => (r.mode === 'realtime') === live).map(r => [r.name, r]));
    const positions: MeasureRow[] = [];
    check(group.startsWith(label + '</h3>'), 'ranking groups changed');
    for (const [, category, name, rank] of group.matchAll(/<li class="cat-([^"]+)" title="([^"]+)"><span class="rk-n">(\d+)<\/span>/g)) {
      const r = pending.get(decode(name));
      check(r && r.category === category && pending.delete(r.name) && Number(rank) === positions.length + 1, 'invalid ranking');
      positions.push(entry(r, [Number(rank)]));
    }
    check(pending.size === 0, 'incomplete ranking');
    add(live ? 'rank-realtime' : 'rank-recorded', label + ' · Rank', url + '#ranking', 'Model ranking · ' + label,
      'The publisher ranks each group separately. Entries with incomplete tests compete on the sets they share with other models.',
      [col('Rank', 'position', 'Position in this group, starting at one.', 'lower')], positions, 0);
  }
  add('audio-price', 'List prices per hour of audio', feed, 'models[].usd_per_audio_hour',
    'The publisher collected vendor prices on ' + doc.pricing_retrieved + '. They cover an hour of audio. The evaluation costs may differ.',
    [col('List price', 'USD/audio hour', 'Vendor list price per hour of audio.')],
    current.filter(r => r.usd_per_audio_hour !== null).map(r => entry(r, [r.usd_per_audio_hour])));
  if (html.includes('class="price-unclear"') && current.some(r => r.name === 'Yoob ASR Pro v2' && r.usd_per_audio_hour === null)) {
    tables.at(-1)!.note = 'The publisher marks the price for Yoob ASR Pro v2 as unclear.';
  }
  add('gpu-runtime', 'Transcription on one NVIDIA L4', feed, 'models[].gpu',
    'The publisher measured nine datasets at native precision. Batch sizes vary by model. Model loading time appears separately.',
    [col('Real-time factor', 'ratio', 'Processing time divided by audio duration.'),
      col('Batch size', 'count', 'Recordings per batch.'), col('Peak GPU memory', 'MB', 'Peak GPU memory during processing.'),
      col('Model loading', 's', 'Time to load the model.'), col('Audio', 's', 'Total audio duration.'),
      col('Sets', 'count', 'Number of datasets in the timing run.')],
    current.filter(r => r.gpu !== null).map(r => {
      const g = r.gpu!;
      const numbers = [g.rtf, g.batch_size, g.peak_gpu_memory_mb, g.model_load_time_s, g.audio_s, g.n_datasets];
      check(r.category === 'open' && r.mode === 'batch' && same(Object.keys(g), ['gpu', 'precision', 'rtf',
        'batch_size', 'peak_gpu_memory_mb', 'model_load_time_s', 'audio_s', 'n_datasets']) && g.rtf > 0 &&
        g.gpu === 'NVIDIA L4' && g.precision === 'native' && g.n_datasets === 9 && numbers.every(nonnegative) &&
        g.audio_s > 0 && Number.isInteger(g.batch_size) && g.batch_size >= 1, 'GPU conditions changed');
      return entry(r, numbers);
    }));
  // The site prints rounded speed, processing time and memory. Keep these
  // separate from the full precision GPU fields in the JSON.
  const gpu = html.match(/<table id="gpu-table">([\s\S]*?)<\/table>/)?.[1];
  const devices = new Map(current.filter(r => r.gpu).map(r => [r.name, r]));
  const displayed: MeasureRow[] = [];
  check(gpu && /Speed[\s\S]*Time per audio hour[\s\S]*Peak memory \(GB\)[\s\S]*Batch size[\s\S]*Mean WER/.test(gpu),
    'GPU display changed');
  for (const [, tr] of gpu.matchAll(/<tr><th scope="row"([\s\S]*?)<\/tr>/g)) {
    const r = devices.get(decode(tr.match(/<bdi>([^<]+)<\/bdi>/)?.[1] ?? ''));
    const cells = [...tr.matchAll(/<td class="num">(?:<bdi>)?([^<]+)(?:<\/bdi>)?<\/td>/g)].map(c => c[1]);
    check(r && devices.delete(r.name) && cells.length === 5 && /^\d+(?:\.\d)?×$/.test(cells[0]), 'GPU display row changed');
    const g = r.gpu!;
    const time = cells[1].match(/^(?:(\d+):(\d\d) minutes|(\d+) seconds)$/);
    check(time && (time[3] !== undefined || Number(time[2]) < 60), 'invalid GPU timing');
    const seconds = time[3] !== undefined ? Number(time[3]) : Number(time[1]) * 60 + Number(time[2]);
    const speed = Number(cells[0].slice(0, -1)), memory = Number(cells[2]);
    check(Math.abs(1 / g.rtf - speed) <= (1 / g.rtf >= 10 ? 0.50001 : 0.050001) &&
      Math.abs(seconds - 3600 * g.rtf) <= 0.50001 && Math.abs(g.peak_gpu_memory_mb / 1024 - memory) <= 0.050001 &&
      Number(cells[3]) === g.batch_size && r.wer_mean_over_active_sets !== null &&
      Math.abs(Number(cells[4]) - 100 * r.wer_mean_over_active_sets) <= 0.050001, 'GPU display disagrees');
    displayed.push(entry(r, [speed, seconds, memory]));
  }
  check(devices.size === 0, 'incomplete GPU display');
  add('gpu-display', 'GPU speed per hour of audio', url + '#gpu', 'Speed on a GPU',
    'The page rounds these figures. The JSON gives the real-time factor and peak memory in MB. Timing excludes model loading.',
    [col('Speed', '×', 'Audio duration divided by processing time.'),
      col('Time per audio hour', 's', 'Processing time in seconds for an hour of audio.'),
      col('Peak memory', 'GB', 'Rounded peak memory as printed by the publisher.')], displayed);
  add('audio-prompts', 'Audio chat · Prompt comparisons', feed, 'models[].wer_mean_by_prompt',
    'The publisher selects a prompt on the same sets it evaluates. This can favor audio chat models. A missing prompt has no published result.',
    [col('Sets', 'count', 'Number of active sets with a selected-prompt result.'),
      ...['No prompt', 'English', 'Hebrew'].map(name => col(name, 'errors/word', 'The publisher’s prompt mean on the available sets.'))],
    current.filter(r => r.mode === 'chat-audio').map(r => entry(r, [Object.keys(web.get(r.name)!.wer).length,
      ...['empty', 'en', 'he'].map(k => r.wer_mean_by_prompt![k] ?? null)])), 4);

  // The latency table uses all FLEURS and Common Voice clips, whereas WER uses only filtered clips.
  const table = html.match(/<table id="rt-table">([\s\S]*?)<\/table>/)?.[1];
  check(table && /First text[\s\S]*First final text[\s\S]*Finalization[\s\S]*Median[\s\S]*90th percentile/.test(table), 'timing columns changed');
  const headers = [...table.matchAll(/<th [^>]*>([^<]+)<\/th>/g)].map(m => m[1]);
  check(headers.join('|') === 'Model|First text|First final text|Finalization|$/audio hour' + '|Median|90th percentile'.repeat(3),
    'timing headers changed');
  const bodies = [...table.matchAll(/<tbody data-set="([^"]+)"[^>]*>([\s\S]*?)<\/tbody>/g)];
  check(same(bodies.map(b => b[1]), sets.map(s => s[3])), 'timing sets changed');
  const rt = current.filter(m => m.mode === 'realtime');
  const lookup = new Map(rt.map(r => [timingName(r.name), r]));
  check(lookup.size === rt.length, 'ambiguous timing names');
  for (const [, code, body] of bodies) {
    const [label, , name] = sets.find(s => s[3] === code)!;
    check(html.includes('value="' + code + '" data-wer="' + label + '"'), 'timing and accuracy mapping changed');
    const setName = code === 'fleurs' ? 'FLEURS, all clips' : code === 'common_voice_17' ? 'Common Voice 17, all clips'
      : code === 'hanna' ? 'Hanna and Yosef, numbers in words only' : name;
    const seen = new Set<string>(), measures: MeasureRow[] = [];
    const cohorts: string[] = [];
    for (const [, tr] of body.matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
      const key = decode(tr.match(/<bdi>([^<]*)<\/bdi>/)?.[1] ?? '');
      const r = lookup.get(key);
      check(r && !seen.has(key), 'unknown or duplicate timing row');
      seen.add(key);
      const cells = [...tr.matchAll(/<td([^>]*)>([^<]*)<\/td>/g)];
      check(cells.length === 7, 'timing row width');
      const price = cells[6][2];
      check(r.usd_per_audio_hour === null ? price === '—' : /^\d+\.\d\d$/.test(price) &&
        Math.abs(Number(price) - r.usd_per_audio_hour) <= 0.0050001, 'timing price mismatch');
      const values = cells.slice(0, 6).map(([, attrs, token], j) => {
        if (token === '—') return null;
        const title = attrs.match(/title="(\d+) clips (of 10 seconds or more|shorter than 10 seconds)"/);
        check(title && /^\d+(?:\.\d+)?$/.test(token) && nonnegative(Number(token)), 'timing unit or clip count changed');
        const i = j < 4 ? 0 : 1;
        check((i === 1 || title[2] === 'of 10 seconds or more') &&
          (!cohorts[i] || cohorts[i] === title[1] + ' ' + title[2]), 'mixed clip conditions');
        cohorts[i] = title[1] + ' ' + title[2];
        return Number(token);
      });
      const plotted = web.get(r.name)!.timing[code];
      if (plotted) check(same(Object.keys(plotted), ['first_final', 'finalize']), 'chart fields changed');
      const extra = [plotted?.first_final ?? null, plotted?.finalize ?? null];
      check(extra.every(v => v === null || nonnegative(v)), 'invalid timing point');
      if (values.every(v => v === null)) {
        check(!plotted && extra.every(v => v === null), 'chart-only timing');
        continue;
      }
      for (const j of [0, 2, 4]) {
        const median = values[j], p90 = values[j + 1];
        check(median === null ? p90 === null : p90 !== null && p90 >= median, 'invalid timing quantiles');
      }
      const short = cohorts[1]?.endsWith('shorter than 10 seconds');
      check(plotted && (values[2] === null) === (extra[0] === null) &&
        (values[0] === null) === (values[2] === null) && values[4] !== null &&
        (extra[1] !== null) === (short || Number(cohorts[1]?.split(' ')[0]) < scope[code][1]), 'missing chart median');
      if (extra[0] !== null) check(values[2] !== null && Math.abs(extra[0] - values[2]) <= (extra[0] < 10 ? 0.005001 : 0.050001), 'inconsistent first final median');
      if (extra[1] !== null && cohorts[1]?.endsWith('shorter than 10 seconds')) {
        check(values[4] !== null && Math.abs(extra[1] - values[4]) <= (extra[1] < 10 ? 0.005001 : 0.050001), 'inconsistent finalization median');
      }
      measures.push(entry(r, [...values, ...extra]));
    }
    check(seen.size === rt.length && cohorts[1], 'incomplete timing rows');
    const lengths = cohorts.map(c => Number(c?.split(' ')[0] ?? 0));
    const nLong = lengths[0] ?? 0, nFinal = lengths[1], short = cohorts[1].endsWith('shorter than 10 seconds');
    const count = scope[code][1];
    check(nLong <= count && (short ? nFinal >= nLong && nFinal + nLong === count : nLong === nFinal && nLong * 2 > count),
      'timing clip counts changed');
    const describe = (c: string) => c.replace(/^(\d+) /, (_, n) => n + (n === '1' ? ' clip ' : ' clips '));
    const first = cohorts[0] ? 'First text and first final text cover ' + describe(cohorts[0]) + '. ' : 'No long clips qualify for the first two measures. ';
    add('timing-' + code.replaceAll('_', '-'), setName + ' · Real-time latency', url + '#realtime', 'Real-time latency · ' + setName,
      first + 'Finalization covers ' + describe(cohorts[1]) + '. The chart reports separate medians by clip length.',
      [...['First text', 'First final text', 'Finalization'].flatMap((metric, j) =>
        ['median', '90th percentile'].map(q => col(metric + ' · ' + q, 's',
          ['From speech start to the first text.', 'From speech start to the first final segment.', 'From recording end to the complete transcript.'][j], 'lower'))),
        col('Chart · First final text', 's', 'Median for clips of at least ten seconds in the publisher’s chart.'),
        col('Chart · Finalization', 's', 'Median for clips shorter than ten seconds in the publisher’s chart.')], measures);
  }
  for (const label of inactive) errors(label, false);
  const earlier = doc.models.filter(r => r.archived || r.superseded);
  const previous = ['ivrit_ai_eval_d1', 'ivrit_ai_eval_whatsapp', 'saspeech', 'fleurs', 'fleurs_clean',
    'hebrew_speech_kan', 'common_voice_17', 'common_voice_17_clean'];
  check(same([...new Set(earlier.flatMap(r => Object.keys(r.wer)))], previous), 'earlier model coverage changed');
  for (const label of previous) errors(label, true);
  return { rows, tables: { [id]: tables } };
}

const board: Leaderboard = {
  benchmark: id, url, feed,
  terms: 'ivrit.ai publishes aggregate results as JSON and CSV and documents the evaluation in its public Hebrew ASR repository.',
  headline: 'The publisher averages errors per reference word across nine equally weighted sets. A score of 0.1 means 10% WER. Only complete evaluations have a mean. Lower is better.',
  aliasesOnly: true, aliases,
  parts: Object.fromEntries(sets.map(([, key, name]) => [key, { name, group: 'Test set', unit: 'score', note: 'Errors per reference word. Values can exceed one.', better: 'lower' as const }])),
  stats: { usdPerAudioHour: { name: 'List price per audio hour', unit: 'usd', note: 'Vendor list price per hour of audio. See the dated price table.' } },
  async fetch() { return parseIvrit(await fetchText(feed)).rows; },
  async fetchWithTables(resolve, retrieved) {
    const raw = await fetchText(feed);
    return ivritSnapshot(raw, await fetchText(url), resolve, retrieved);
  },
};
export default board;
