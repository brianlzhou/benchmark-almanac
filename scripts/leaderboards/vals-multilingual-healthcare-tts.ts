// Vals AI rounds the first two voices to 62.20%. The chart distinguishes them at 62.201% and 62.199%.
// Use the chart's model keys for every language. The table links to provider websites, not to model IDs.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { valsPage, valsView } from './vals-index.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = valsPage('multilingual-healthcare-tts');
const languages = {
  de: 'German', en: 'English (US)', es: 'Spanish (Spain)',
  fr: 'French', it: 'Italian', pt: 'Portuguese (Brazil)',
};
export const originalVoices: ReadonlyMap<string, string> = new Map([
  ['Gemini 3.8 Flash TTS', 'google/gemini-3.8-flash-tts'],
  ['Gemini 4 Live', 'google/gemini-4-live'],
  ['Gemini 3.8 Flash Lite TTS', 'google/gemini-3.8-flash-lite-tts'],
  ['Voxtral Mini TTS', 'mistral/voxtral-mini-tts-3-0'],
  ['MiniMax Speech 2.8 HD', 'minimax/speech-2.8-hd'],
  ['MAI-Voice 2.1', 'microsoft/MAI-Voice-2.1'],
  ['MiniMax Speech 2.8 Turbo', 'minimax/speech-2.8-turbo'],
  ['Grok TTS', 'xai/grok-tts'],
  ['Qwen 3.1 TTS Plus', 'alibaba/qwen-audio-3.1-tts-plus'],
  ['ElevenLabs v4 Turbo', 'elevenlabs/eleven_v4_turbo'],
  ['ElevenLabs v4', 'elevenlabs/eleven_v4'],
  ['Cartesia Sonic 3.6', 'cartesia/sonic-3.6'],
  ['Inworld TTS-2', 'inworld/inworld-tts-2'],
  ['Bland BTTS-3', 'bland/btts-3'],
  ['OpenAI Realtime 2.1', 'openai/gpt-realtime-2.1'],
  ['Speechify Simba 3.5', 'speechify/simba-3.5'],
  ['AssemblyAI TTS-1', 'assemblyai/assemblyai-tts-1'],
  ['Deepgram Aura-2', 'deepgram/aura-2-thalia-en'],
]);
const stats: Record<string, BoardStat> = {
  latency: { name: 'Generation time per line', unit: 'seconds', better: 'lower' },
};
for (const [lang, name] of Object.entries(languages)) {
  stats[lang + 'Latency'] = { name: name + ' generation time per line', unit: 'seconds', better: 'lower' };
  stats[lang + 'Cost'] = { name: name + ' cost per line', unit: 'usd', better: 'lower' };
}

// The category charts link each displayed name to a model key. Never match by
// rank or rounded score. New voices must appear in the charts and every task.
function voiceKeys(html: string) {
  const keys = new Map<string, string>();
  for (const [tag] of html.matchAll(/<[^>]*\bdata-entity-row="[^"]+"[^>]*>/g)) {
    const key = tag.match(/\bdata-entity-row="([^"]+)"/)?.[1];
    const name = tag.match(/\baria-label="([^"]+): [0-9.]+%"/)?.[1];
    if (!key || !name || !/^[^/\s]+\/[^/\s]+$/.test(key)) throw new Error('Invalid Vals voice label');
    const model = text(name);
    if (keys.has(model) && keys.get(model) !== key) throw new Error('Conflicting Vals voice: ' + model);
    keys.set(model, key);
  }
  for (const [model, key] of originalVoices) {
    if (keys.get(model) !== key) throw new Error('Missing or renamed Vals voice: ' + model);
  }
  return keys;
}

export function healthcareTtsRows(html: string, view: Awaited<ReturnType<typeof valsView>>): LeaderboardRow[] {
  const voices = voiceKeys(html);
  const [header, ...body] = tables(html)[0] ?? [];
  const md = view?.metadata;
  const tasks = view?.tasks;
  if (md?.benchmark_id !== 'multilingual_healthcare_tts' || md.version !== '1' ||
      header?.map(c => c.text).join('|') !== 'Rank|Model|Term Pass Rate (%)|Cost / Test|Generation Time' ||
      !tasks || body.length !== voices.size || Object.keys(tasks).length !== 7)
    throw new Error('Multilingual Healthcare TTS edition or roster changed');
  for (const [key, label] of Object.entries({ overall: 'Overall', ...languages })) {
    if (md.tasks?.[key] !== label || Object.keys(tasks[key] ?? {}).length !== voices.size)
      throw new Error('Multilingual Healthcare TTS task changed: ' + key);
  }
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (const cells of body) {
    const [rank, model, rate, price, time] = cells.map(c => c.text);
    const id = voices.get(model);
    if (cells.length !== 5 || !id || seen.has(id) || rank !== String(rows.length + 1))
      throw new Error('Unexpected Multilingual Healthcare TTS entry: ' + model);
    seen.add(id);
    const metrics: Record<string, number> = {};
    for (const key of ['overall', ...Object.keys(languages)]) {
      const run = tasks[key][id];
      const { accuracy, latency, stderr, cost_per_test: cost } = run ?? {};
      if (cost === undefined || accuracy == null || !(accuracy >= 0 && accuracy <= 100) || !Number.isFinite(accuracy) ||
          latency == null || !(latency > 0) || !Number.isFinite(latency) ||
          stderr == null || !(stderr >= 0) || !Number.isFinite(stderr) ||
          (cost === null ? id !== 'microsoft/MAI-Voice-2.1' : !(cost > 0) || !Number.isFinite(cost)))
        throw new Error('Incomplete Multilingual Healthcare TTS result: ' + model + ' ' + key);
      if (key === 'overall') {
        // The chart rounds independently to three decimals. Accept half a displayed unit plus half a chart unit.
        if (!/^\d+[.]\d{2}$/.test(rate) || Math.abs(Number(rate) - accuracy) > 0.00551 ||
            !/^\d+[.]\d{2}s$/.test(time) || Math.abs(parseFloat(time) - latency) > 0.00551 ||
            (cost === null ? price !== '-' : !/^\$\d+[.]\d{4}$/.test(price) || Math.abs(Number(price.slice(1)) - cost) > 0.00005051))
          throw new Error('Multilingual Healthcare TTS chart disagrees with the table: ' + model);
        metrics.latency = latency;
        metrics.stderr = stderr;
        rows.push({ model, score: accuracy, preserveScorePrecision: true, cost: cost ?? undefined, preserveCostPrecision: true, metrics });
      } else {
        metrics[key] = accuracy;
        metrics[key + 'Latency'] = latency;
        metrics[key + 'Stderr'] = stderr;
        if (cost !== null) metrics[key + 'Cost'] = cost;
      }
    }
    // The six language scores and overall rate each have up to three decimal places.
    const total = Object.keys(languages).reduce((sum, key) => sum + metrics[key], 0);
    if (Math.abs(total / 6 - rows[rows.length - 1].score) > 0.001001)
      throw new Error('Multilingual Healthcare TTS language breakdown changed: ' + model);
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'vals-multilingual-healthcare-tts',
  url,
  feed: url + ' (leaderboard table and linked benchmark chart JSON)',
  terms: 'Vals AI identifies Multilingual Healthcare TTS leaderboard data as CC BY 4.0 in the page metadata.',
  headline: 'Vals AI gives each language equal weight in the overall term pass rate. Cost and generation time cover one line.',
  aliases: {
    'Voxtral Mini TTS': 'voxtral-mini-tts-3-0',
    'ElevenLabs v4 Turbo': 'eleven-v4-turbo',
    'OpenAI Realtime 2.1': 'gpt-realtime-2-1',
  },
  parts: languages,
  stats,
  async fetch() {
    const html = await fetchText(url);
    return healthcareTtsRows(html, await valsView(html));
  },
};
export default board;
