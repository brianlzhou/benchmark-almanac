// Coval times live voice services. Its first modality, speech to text, ranks time to final segment.
// The headline is mean latency in milliseconds. Lower is better.
// The reader checks 24 hours, then 7 and 30 days. The setting records the selected window.
import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

interface Entry {
  provider: string; model: string; metric_type: string; avg_value: number; sample_count: number;
  insufficient_samples: boolean; stddev_value: number; p25: number; p50: number; p75: number; p90: number; p95: number;
}
const feed = 'https://benchmarks-api-6wxgp27p2a-ue.a.run.app/v1/results/aggregates?benchmark=STT&window=24h&include_series=false';
const board: Leaderboard = {
  benchmark: 'coval-voice-benchmarks', url: 'https://benchmarks.coval.ai/stt', feed,
  terms: 'Coval publishes the benchmark code under Apache 2.0. Its aggregate host disallows automated reads. https://benchmarks-api-6wxgp27p2a-ue.a.run.app/robots.txt',
  headline: 'Coval ranks speech-to-text services by mean time to the final segment, so this is that latency in milliseconds. Lower is better.',
  stats: {
    TTFS: { name: 'Time to final segment', unit: 'seconds', better: 'lower' },
    TTFT: { name: 'Time to first token', unit: 'seconds', better: 'lower' },
    AudioToFinal: { name: 'Audio to final latency', unit: 'seconds', better: 'lower' },
    RTF: { name: 'Real-time factor', unit: 'score', better: 'lower' },
    WER: { name: 'Word error rate', unit: '%', better: 'lower' },
    p25: { name: 'Time to final segment p25', unit: 'ms', better: 'lower' },
    p50: { name: 'Time to final segment p50', unit: 'ms', better: 'lower' },
    p75: { name: 'Time to final segment p75', unit: 'ms', better: 'lower' },
    p90: { name: 'Time to final segment p90', unit: 'ms', better: 'lower' },
    p95: { name: 'Time to final segment p95', unit: 'ms', better: 'lower' },
  },
  async fetch() {
    let entries: Entry[] = [];
    let usedWindow = '24h';
    let asOf: string | undefined;
    for (const win of ['24h', '7d', '30d']) {
      const api = `https://benchmarks-api-6wxgp27p2a-ue.a.run.app/v1/results/aggregates?benchmark=STT&window=${win}&include_series=false`;
      const data = await fetchJson<{ benchmark: string; model_stats: Entry[]; snapshot?: { as_of?: string } }>(api);
      if (data.benchmark !== 'STT') throw new Error('Coval STT benchmark changed');
      const ranked = data.model_stats.filter(e => e.metric_type === 'TTFS' && e.insufficient_samples === false);
      if (ranked.length >= 2) {
        entries = data.model_stats;
        usedWindow = win;
        asOf = data.snapshot?.as_of?.slice(0, 10);
        break;
      }
    }
    const ranked = entries.filter(e => e.metric_type === 'TTFS' && e.insufficient_samples === false);
    if (ranked.length < 2) throw new Error('Missing ranked time to final segment entries');
    const winLabel = usedWindow === '24h' ? 'last 24 hours' : `last ${usedWindow}`;
    return checked(ranked.map(entry => {
      const metrics: Record<string, number> = { p25: entry.p25 * 1000,
        p50: entry.p50 * 1000, p75: entry.p75 * 1000, p90: entry.p90 * 1000, p95: entry.p95 * 1000 };
      if (Number.isFinite(entry.stddev_value)) metrics.std = entry.stddev_value * 1000;
      for (const e of entries.filter(e => e.provider === entry.provider && e.model === entry.model && !e.insufficient_samples)) {
        if (!Number.isFinite(e.avg_value)) continue;
        metrics[e.metric_type] = e.avg_value;
      }
      if (!Object.values(metrics).every(Number.isFinite)) throw new Error('Missing STT distribution');
      return { model: entry.model, setting: `${entry.provider} speech to text, ${winLabel}`,
        ...(asOf ? { date: asOf } : {}),
        score: entry.avg_value * 1000, trials: entry.sample_count, metrics };
    }), ranked.length);
  },
};
export default board;
