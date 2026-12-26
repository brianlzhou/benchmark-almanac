// Hebrew Transcription Leaderboard by ivrit.ai evaluates Hebrew ASR systems by Word Error Rate (WER).
// Reads benchmark.csv from the Apache-2.0 Hugging Face Space and computes mean WER (%) across all five datasets.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { round, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

// The new site averages nine test sets. Retain the last public five-set edition.
const URL = 'https://huggingface.co/spaces/ivrit-ai/hebrew-transcription-leaderboard/blob/a9979174db992e406206e7dd16d0e45728379989/benchmark.csv';
const FEED = 'https://huggingface.co/spaces/ivrit-ai/hebrew-transcription-leaderboard/raw/a9979174db992e406206e7dd16d0e45728379989/benchmark.csv';

const DATASETS: [string, string, string][] = [
  ['ivrit-ai/eval-d1', 'evalD1', 'ivrit.ai eval-d1'],
  ['ivrit-ai/eval-whatsapp', 'evalWhatsapp', 'ivrit.ai eval-whatsapp'],
  ['ivrit-ai/saspeech', 'saspeech', 'ivrit.ai SASPEECH'],
  ['google/fleurs/he', 'fleursHe', 'FLEURS Hebrew'],
  ['imvladikon/hebrew_speech_kan', 'kan', 'KAN Broadcast Speech'],
];

const board: Leaderboard = {
  benchmark: 'hebrew-transcription-leaderboard-ivrit',
  url: URL,
  feed: FEED,
  // The fixed report comes from the last five-set CSV. Recheck the original file only.
  static: 'paper',
  archived: { date: '2026-12-01', url: FEED },
  aliasesOnly: true,
  terms: 'Apache-2.0 Hugging Face Space published by ivrit.ai with robots.txt permitting raw file reads.',
  headline: 'The Almanac averages five word error rates from the December 1, 2026 CSV. The current leaderboard uses nine test sets.',
  parts: Object.fromEntries(DATASETS.map(([, key, name]) => [key, { name, group: 'Dataset', better: 'lower' as const }])),
  aliases: {
    'deepgram/nova-3': 'deepgram-nova-3',
    'openai/gpt-4o-mini-transcribe': 'gpt-4o-mini-transcribe',
    'openai/gpt-4o-transcribe': 'gpt-4o-transcribe',
    'faster-whisper/large-v3': 'whisper-large-v3',
    'faster-whisper/large-v3-turbo': 'whisper-large-v3-turbo',
    'faster-whisper/large-v2': 'whisper-large-v2',
    'elevenlabs/scribe_v1': 'elevenlabs-scribe',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = await fetchText(FEED);
    if (createHash('sha256').update(csv).digest('hex') !== 'ab27d95f31f1ef94f81ec369a5fd6b7d2256befefb8ee5dc006608885f387c6b') {
      throw new Error('The five-dataset ivrit.ai snapshot changed');
    }
    const records = parseCsv(csv);
    const rows: LeaderboardRow[] = [];
    for (const r of records) {
      const engine = (r.engine ?? '').trim();
      const rawModel = (r.model ?? '').trim();
      if (!engine || !rawModel) continue;

      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [col, key] of DATASETS) {
        const v = Number(r[col]);
        if (!Number.isFinite(v)) continue;
        const pct = round(v * 100, 2);
        metrics[key] = pct;
        vals.push(v * 100);
      }
      if (vals.length !== DATASETS.length) continue;

      // Preserve ivrit-ai fine-tunes under their full Hugging Face repo id so they do not credit stock Whisper.
      const model = rawModel.includes('/') ? rawModel : `${engine}/${rawModel}`;
      const meanWer = round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
      rows.push({ model, score: meanWer, metrics });
    }
    return verifyRows(rows, 15, 'Hebrew Transcription Leaderboard');
  },
};

export default board;
