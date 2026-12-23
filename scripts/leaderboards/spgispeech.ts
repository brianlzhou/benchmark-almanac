// SPGISpeech tests transcription of financial recordings. The Open ASR leaderboard reports normalized word error rate on the English test set.
// The public Space includes its displayed short-form table in its Gradio configuration.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://hf-audio-open-asr-leaderboard.hf.space/config';
// The v1.20 release replaces the Odesa API result with an open ensemble.
// https://huggingface.co/spaces/hf-audio/open_asr_leaderboard/blob/475e81ad72000e8757894116fdd6259994da7b88/init.py
const odesa = 'SperoAI/odesa-1-pro';
const newEnsembles = new Set([odesa, 'kiefer/sophea-asr-k2', 'AISpeech/aispeech-ASR-pro-1212-hf']);
// Earlier releases used these unqualified names. Preserve their existing identities.
const earlierEnsembles = new Set(['ishiki-labs/ishiki-asr-1.0', 'Banafo/KrokoMusci', 'oruk/oruk-flagship']);
// Open ASR v1.20.1 removed these six configurations on December 22.
// https://huggingface.co/spaces/hf-audio/open_asr_leaderboard/blob/f94ef82a41f8f23e6c647d50da1f5bd32e0b5a9a/init.py
// Keep the December 18 WER and suite speed at the precision of the archived score file.
const archived: [string, number, number, string?][] = [
  ['qvac/TranscribePsy-250M-EU-sub', 8.39, 5799.4],
  ['hf-audio/omniasr-ctc-7b-v2', 5.16, 579.75],
  ['futo-org/asr4all-l', 4.71, 20971],
  ['soundsgoodai/Zipformer-cr-ctc-transducer-XL-290M (fast-gpu-asr, ctc_greedy_search)', 2.75, 24659, 'https://github.com/SoundsGoodAI/fast-gpu-asr'],
  ['oruk/orukqwen-asr-1.7b', 2.74, 710.44],
  ['abr-ai/niagara-84m-batch.en', 2.61, 1940.8],
];
const board: Leaderboard = {
  benchmark: 'spgispeech', host: 'Open ASR Leaderboard',
  url: 'https://huggingface.co/spaces/hf-audio/open_asr_leaderboard', feed,
  headline: 'Normalized word error rate on the SPGISpeech test set. Odesa-1 Pro without the ensemble label is the earlier API run.',
  aliases: {
    "nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B": "nemotron-3-5-transcribe-30b-a4b",
    "openai/whisper-large-v3": "whisper-large-v3",
    "openai/whisper-large-v3-turbo": "whisper-large-v3-turbo",
    "google/gemma-4-E4B-it": "gemma-4-e4b-it"
},
  terms: 'The public Space is subject to the Hugging Face terms at https://huggingface.co/terms-of-service.',
  sources: {
    v1200: {
      name: 'Open ASR v1.20.0', published: '2026-12-18',
      url: 'https://huggingface.co/spaces/hf-audio/open_asr_leaderboard/blob/475e81ad72000e8757894116fdd6259994da7b88/init.py',
      feed: 'https://github.com/brianlzhou/benchmark-almanac/blob/fa9e09d1cb2fe204dc6238026f574c4969033244/data/scores/rows/s.json',
      terms: 'The Almanac recorded these public Open ASR results on December 18, 2026.',
    },
  },
  stats: {
    rtfx: { name: 'Inverse real-time factor', unit: 'speedup', better: 'higher', note: 'Average transcription speed across the Open ASR suite.' },
  },
  async fetch() {
    type Table = { headers: string[]; data: (string | number | null)[][] };
    const config = await fetchJson<{ components: { type: string; props: { value?: Table } }[] }>(feed);
    const table = config.components.find(c => c.type === 'dataframe' && c.props.value?.headers.includes('SPGISpeech') && c.props.value.headers.some(h => h.startsWith('Average WER')))?.props.value;
    if (!table) throw new Error('Open ASR short-form WER table missing');
    const nameIndex = table.headers.indexOf('model');
    const wer = table.headers.indexOf('SPGISpeech');
    const rtfxIdx = table.headers.findIndex(h => h.startsWith('RTFx'));
    if (nameIndex < 0 || rtfxIdx < 0) throw new Error('Open ASR model or RTFx column missing');
    const observed = new Set<string>();
    const rows: LeaderboardRow[] = table.data.filter(r => r[wer] != null).map(r => {
      const link = String(r[nameIndex]).match(/<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/i);
      const score = r[wer];
      if (!link || typeof score !== 'number' || !Number.isFinite(score) || score < 0 || r.length !== table.headers.length) throw new Error('Invalid SPGISpeech row');
      const rtfx = r[rtfxIdx] ?? undefined;
      if (rtfx !== undefined && (typeof rtfx !== 'number' || !Number.isFinite(rtfx) || rtfx <= 0))
        throw new Error('Invalid SPGISpeech transcription speed');
      const name = text(link[2]);
      const ensemble = String(r[nameIndex]).includes('title="Ensemble: combines multiple models"');
      const open = String(r[nameIndex]).includes('title="Open weights"');
      if (observed.has(name) || (newEnsembles.has(name) && !ensemble) ||
          (name === odesa && (!open || link[1] !== 'https://huggingface.co/' + odesa || rtfx === undefined || rtfx <= 0)))
        throw new Error('Review SPGISpeech submission identity for ' + name);
      observed.add(name);
      const model = ensemble && !earlierEnsembles.has(name) ? name + ' (ensemble)' : name;
      return { model, link: link[1], score, ...(rtfx !== undefined ? { metrics: { rtfx } } : {}) };
    });
    // Check the live table before adding historical observations.
    // https://github.com/brianlzhou/benchmark-almanac/blob/86fdd4f1566fdadfac3900c2b26d2bea3b6adb55/data/scores/rows/s.json
    checked(rows, 91);
    if ([...newEnsembles].some(name => !observed.has(name))) throw new Error('Missing SPGISpeech ensemble');
    rows.push({ model: odesa, score: 1.81, link: 'https://spero.patientdesk.ai/docs/transcriptions' });
    for (const [model, score, rtfx, link] of archived) {
      if (observed.has(model)) throw new Error('Review returning SPGISpeech submission: ' + model);
      rows.push({ model, score, metrics: { rtfx }, link: link ?? 'https://huggingface.co/' + model, source: 'v1200' });
    }
    return rows;
  },
};
export default board;
