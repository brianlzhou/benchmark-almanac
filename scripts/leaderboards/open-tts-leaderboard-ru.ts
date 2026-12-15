import { round } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const SITE = 'https://huggingface.co/spaces/ESpeech/open_tts_leaderboard_ru';
const FEED = 'https://huggingface.co/spaces/ESpeech/open_tts_leaderboard_ru/raw/main/data.json';

interface RuTtsEntry {
  engine?: string;
  voice?: string;
  cer?: number | null;
  utmos?: number | null;
  xrt_gpu?: number | null;
  xrt_cpu?: number | null;
  encodec_fad?: number | null;
}

export default {
  benchmark: 'open-tts-leaderboard-ru',
  url: SITE,
  feed: FEED,
  terms:
    'Live Russian TTS evaluation dataset published on the ESpeech/open_tts_leaderboard_ru Hugging Face Space (data.json).',
  stats: {
    utmos: { name: 'UTMOS', unit: 'score', better: 'higher' },
    xrtGpu: { name: 'GPU Real-Time Factor', unit: 'score', better: 'lower' },
    encodecFad: { name: 'EnCodec FAD', unit: 'score', better: 'lower' },
  },
  headline:
    'Mean Character Error Rate (CER %, lower is better) per Russian text-to-speech engine averaged across its evaluated voices in the ESpeech Open TTS Leaderboard RU dataset, paired with mean UTMOS, GPU real-time factor, and EnCodec FAD in stats.',
  aliases: {
    XTTS2: 'xtts-v2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const res = await fetch(FEED);
    if (!res.ok) throw new Error(`open-tts-leaderboard-ru: HTTP ${res.status}`);
    const data = (await res.json()) as RuTtsEntry[];
    const byEngine = new Map<string, RuTtsEntry[]>();
    for (const item of data) {
      const eng = item.engine?.trim();
      if (!eng || typeof item.cer !== 'number' || !Number.isFinite(item.cer)) continue;
      const arr = byEngine.get(eng) ?? [];
      arr.push(item);
      byEngine.set(eng, arr);
    }
    const meanOf = (vals: number[]) =>
      vals.length > 0 ? round(vals.reduce((a, b) => a + b, 0) / vals.length, 3) : undefined;

    const rows: LeaderboardRow[] = [];
    for (const [engine, entries] of byEngine) {
      const cer = meanOf(entries.map((e) => e.cer as number));
      if (cer === undefined) continue;
      const utmos = meanOf(entries.map((e) => e.utmos).filter((v): v is number => typeof v === 'number' && Number.isFinite(v)));
      const xrtGpu = meanOf(entries.map((e) => e.xrt_gpu).filter((v): v is number => typeof v === 'number' && Number.isFinite(v)));
      const encodecFad = meanOf(
        entries.map((e) => e.encodec_fad).filter((v): v is number => typeof v === 'number' && Number.isFinite(v)),
      );
      const metrics: Record<string, number> = {};
      if (utmos !== undefined) metrics.utmos = utmos;
      if (xrtGpu !== undefined) metrics.xrtGpu = xrtGpu;
      if (encodecFad !== undefined) metrics.encodecFad = encodecFad;
      rows.push({
        model: engine,
        score: round(cer, 2),
        ...(Object.keys(metrics).length > 0 ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`open-tts-leaderboard-ru: expected >=15 engines, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
