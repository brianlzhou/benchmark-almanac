// Modulate Speech-to-Text Benchmark: WER, latency, and price across 9 hosted and local STT models on 60 audio files.
// Reads results/results.csv from the public MIT-licensed GitHub repository.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const URL = 'https://github.com/modulate-ai/speech-to-text-benchmark';
const FEED = 'https://raw.githubusercontent.com/modulate-ai/speech-to-text-benchmark/main/results/results.csv';

const DISPLAY_NAME: Record<string, string> = {
  velma: 'Velma Transcribe (english-fast)',
  deepgram: 'Deepgram Nova-3',
  assemblyai: 'AssemblyAI Universal-3.5-Pro',
  chirp_3: 'Google Chirp 3',
  mai_transcribe_2: 'Microsoft MAI-Transcribe 2',
  moonshine_tiny: 'Moonshine Tiny',
  moonshine_base: 'Moonshine Base',
  whisper_cpp_tiny: 'whisper.cpp tiny.en',
  whisper_cpp_base: 'whisper.cpp base.en',
};

const board: Leaderboard = {
  benchmark: 'modulate-stt-benchmark',
  url: URL,
  feed: FEED,
  terms: 'Modulate AI publishes results.csv publicly on GitHub under the MIT license.',
  parts: {
    librispeech: { name: 'LibriSpeech clean (20 files)', group: 'Dataset', unit: '%', better: 'lower' },
    voxpopuli: { name: 'VoxPopuli en (20 files)', group: 'Dataset', unit: '%', better: 'lower' },
    commonvoice: { name: 'Common Voice 17 en (20 files)', group: 'Dataset', unit: '%', better: 'lower' },
  },
  stats: {
    medianLatency: { name: 'Median latency', unit: 'seconds', better: 'lower', note: 'Median wall-clock seconds per file across the 60 files.' },
    meanLatency: { name: 'Mean latency', unit: 'seconds', better: 'lower', note: 'Mean wall-clock seconds per file across the 60 files.' },
    pricePerHour: { name: 'Price per audio hour', unit: 'usd', better: 'lower', note: 'Published batch USD per audio hour (0 for local models).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csvText = await fetchText(FEED);
    const records = parseCsv(csvText);
    const byEngine = new Map<string, Record<string, Record<string, string>>>();
    for (const r of records) {
      if (!r.engine || !r.dataset) continue;
      const map = byEngine.get(r.engine) ?? {};
      map[r.dataset.trim().toLowerCase()] = r;
      byEngine.set(r.engine, map);
    }
    const rows: LeaderboardRow[] = [];
    for (const [engine, map] of byEngine) {
      const ov = map.overall;
      if (!ov) continue;
      const wer = Number(ov.wer_percent);
      if (!Number.isFinite(wer)) continue;
      const metrics: Record<string, number> = {};
      for (const ds of ['librispeech', 'voxpopuli', 'commonvoice'] as const) {
        const v = map[ds] ? Number(map[ds].wer_percent) : NaN;
        if (Number.isFinite(v)) metrics[ds] = v;
      }
      const med = Number(ov.median_latency_s);
      if (Number.isFinite(med)) metrics.medianLatency = med;
      const mean = Number(ov.mean_latency_s);
      if (Number.isFinite(mean)) metrics.meanLatency = mean;
      const price = Number(ov.price_per_hour_usd);
      if (Number.isFinite(price)) metrics.pricePerHour = price;
      const date = ov.tested_on && /^\d{4}-\d{2}-\d{2}$/.test(ov.tested_on) ? ov.tested_on : undefined;
      rows.push({
        model: DISPLAY_NAME[engine] ?? (ov.model ? `${engine} (${ov.model})` : engine),
        score: wer,
        ...(ov.deployment ? { setting: ov.deployment } : {}),
        ...(date ? { date } : {}),
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`Modulate STT returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
