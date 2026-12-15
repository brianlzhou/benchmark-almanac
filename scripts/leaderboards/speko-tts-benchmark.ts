// Speko Text-to-Speech Benchmark: naturalness Elo from blind human A/B comparisons on phone-agent lines (mean 1500,
// higher is better), alongside automated naturalness estimates marked with a leading tilde (~) in data.json.
// Secondary measures keep human panel win rate, time to first audio (p50 ms), reading robustness (0 to 1), voice drift,
// and vendor rate-card cost per 1M characters.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://speko.com/benchmarks/tts';
const FEED = 'https://speko.com/benchmarks/data.json';

interface Cell {
  v?: string;
  ci?: string;
  hi?: number | null;
  s?: number | null;
  measured?: string;
}

interface TtsRow {
  provider?: string;
  model?: string;
  id?: string;
  measured?: string;
  cells?: {
    natural?: Cell;
    ci?: Cell;
    drift?: Cell;
    synth?: Cell;
    robustness?: Cell;
    cost?: Cell;
  };
}

interface DataFile {
  site?: { measured?: string };
  boards?: { id: string; measured?: string; rows?: TtsRow[] }[];
}

function modelLabel(provider: string | undefined, model: string): string {
  const p = provider?.trim();
  if (!p || /^out of set$/i.test(p)) return model;
  const lowM = model.toLowerCase();
  const lowP = p.toLowerCase().split(/\s+/)[0];
  // Only drop the provider prefix when it is the model's own lab; preserve third-party hosts (Nari, Hopper, Avartha).
  if (
    lowM.startsWith(lowP) ||
    (lowP === 'elevenlabs' && /^eleven/i.test(model)) ||
    (lowP === 'openai' && /^gpt-/i.test(model)) ||
    (lowP === 'xai' && /^grok/i.test(model))
  ) {
    return model;
  }
  return `${p} ${model}`;
}

const board: Leaderboard = {
  benchmark: 'speko-tts-benchmark',
  url: URL,
  feed: FEED,
  terms: 'Public benchmark JSON on speko.com; robots.txt allows /benchmarks/data.json with Content-Signal ai-train=yes, search=yes, ai-input=yes.',
  aliases: {
    'Speechify simba-3.2': 'simba-3-2',
  },
  stats: {
    winRate: { name: 'Human panel win rate', unit: '%', better: 'higher', note: 'Head-to-head blind listener win rate against the field.' },
    synthP50: { name: 'Time to first audio (p50)', unit: 'ms', better: 'lower', note: 'Median vendor-direct US East synthesis latency.' },
    synthP90: { name: 'Time to first audio (p90)', unit: 'ms', better: 'lower', note: 'The upper percentile of the vendor-direct US East synthesis measurements.' },
    robustness: { name: 'Reading robustness', unit: 'score', better: 'higher', note: 'Score from 0 to 1 for speaking numbers, dates, currency and operators accurately.' },
    drift: { name: 'Voice drift', unit: 'score', better: 'lower', note: 'Mean pairwise embedding distance over 20 repeats.' },
    costPer1MChars: { name: 'Cost per 1M characters', unit: 'usd', better: 'lower', note: 'Vendor rate-card price per million input characters.' },
  },
  chart: {
    title: 'Naturalness Elo vs. time to first audio (p50)',
    x: { key: 'synthP50', label: 'Time to first audio (p50)', unit: 'ms', better: 'lower', log: true },
    y: { key: 'score', label: 'Naturalness Elo', unit: 'elo', better: 'higher' },
    note: 'Blind human A/B naturalness Elo (or automated estimate) against median US East synthesis latency.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<DataFile>(FEED);
    const tts = data.boards?.find((b) => b.id === 'tts');
    if (!tts?.rows?.length) throw new Error('Speko TTS board missing from data.json');
    const rows: LeaderboardRow[] = [];
    for (const r of tts.rows) {
      const rawModel = r.model?.trim();
      const nat = r.cells?.natural;
      if (!rawModel || typeof nat?.s !== 'number' || !Number.isFinite(nat.s)) continue;
      const estimated = typeof nat.v === 'string' && nat.v.trim().startsWith('~');
      const metrics: Record<string, number> = {};
      // The percentage interval belongs to the panel win rate. The headline is Elo.
      const panel = r.cells?.ci;
      if (typeof panel?.s === 'number' && Number.isFinite(panel.s)) {
        metrics.winRate = panel.s;
        const range = typeof panel.ci === 'string' && panel.ci.match(/^\s*(\d+(?:\.\d+)?)\s*%?\s*[–-]\s*(\d+(?:\.\d+)?)\s*%\s*$/);
        if (range) {
          const lo = Number(range[1]);
          const hi = Number(range[2]);
          if (lo <= panel.s && panel.s <= hi && hi > lo && hi <= 100) {
            metrics.winRateLow = lo;
            metrics.winRateHigh = hi;
          }
        }
      }
      const synth = r.cells?.synth;
      if (typeof synth?.s === 'number' && Number.isFinite(synth.s)) {
        metrics.synthP50 = synth.s;
        if (typeof synth.hi === 'number' && Number.isFinite(synth.hi) && synth.hi >= synth.s && /^p50[–-]p90\b/i.test(synth.ci ?? '')) {
          metrics.synthP90 = synth.hi;
        }
      }
      if (typeof r.cells?.robustness?.s === 'number' && Number.isFinite(r.cells.robustness.s)) {
        metrics.robustness = Math.round(r.cells.robustness.s) / 100;
      }
      if (typeof r.cells?.drift?.s === 'number' && Number.isFinite(r.cells.drift.s)) metrics.drift = r.cells.drift.s;
      if (typeof r.cells?.cost?.s === 'number' && Number.isFinite(r.cells.cost.s)) metrics.costPer1MChars = r.cells.cost.s;
      const date = [r.measured, r.cells?.natural?.measured, tts.measured, data.site?.measured]
        .find((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d));
      rows.push({
        model: modelLabel(r.provider, rawModel),
        score: nat.s,
        ...(estimated ? { setting: 'automated estimate' } : {}),
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`Speko TTS: expected at least 20 scored rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
