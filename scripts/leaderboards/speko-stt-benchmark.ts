// Speko Speech-to-Text Benchmark: streaming and batch word error rates, latency and cost across STT APIs.
// Reads Speko's CC BY 4.0 benchmark JSON (boards[id="stt"]).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://speko.com/benchmarks/data.json';

interface Cell {
  s?: number | null;
  ci?: string;
  measured?: string;
}

interface Entry {
  provider: string;
  model: string;
  id?: string;
  measured?: string;
  measuredStream?: string;
  cells: Record<string, Cell>;
}

const board: Leaderboard = {
  benchmark: 'speko-stt-benchmark',
  url: 'https://speko.com/benchmarks/stt',
  feed: FEED,
  terms: 'Speko publishes its benchmark JSON under CC BY 4.0. Credit Speko and identify changes. robots.txt allows the feed path.',
  headline: 'Streaming conversational word error rate on 283 EdAcc clips across 60 speakers. Read-speech streaming and batch WER appear as separate parts.',
  parts: {
    werStream: { name: 'Read speech (streaming)', unit: '%', better: 'lower', note: 'Streaming WER on 1,541 FLEURS read-English clips.' },
    werBatch: { name: 'Read speech (batch)', unit: '%', better: 'lower', note: 'Batch API WER on 50 FLEURS read-English clips.' },
  },
  stats: {
    endpoint: { name: 'Finalize latency', unit: 'ms', better: 'lower', note: 'Median end-of-speech to final transcript latency from US East.' },
    ttft: { name: 'Time to first token', unit: 'ms', better: 'lower', note: 'Median time to first partial word from US East.' },
    costPerMin: { name: 'Cost per minute', unit: 'usd', better: 'lower', note: 'Vendor list streaming price per minute of audio.' },
  },
  chart: {
    title: 'Word error rate vs finalize latency',
    x: { key: 'endpoint', label: 'Finalize p50', unit: 'ms', better: 'lower' },
    y: { key: 'score', label: 'Conversational WER', unit: '%', better: 'lower' },
    note: 'Streaming conversational WER against median end-of-speech finalization latency.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ boards: { id: string; rows: Entry[] }[] }>(FEED);
    const stt = data.boards.find((b) => b.id === 'stt');
    const rows = stt?.rows.filter((r) => typeof r.cells?.werConv?.s === 'number' && Number.isFinite(r.cells.werConv.s));
    if (!rows || rows.length < 20) throw new Error('Speko STT: missing conversational streaming WER rows');
    return rows.map((r) => {
      const conv = r.cells.werConv;
      const ci = conv.ci?.match(/([\d.]+)[–-]([\d.]+)%/);
      const metrics: Record<string, number> = {};
      if (typeof r.cells.werStream?.s === 'number' && Number.isFinite(r.cells.werStream.s)) {
        metrics.werStream = Math.round(r.cells.werStream.s * 100) / 100;
      }
      if (typeof r.cells.wer?.s === 'number' && Number.isFinite(r.cells.wer.s)) {
        metrics.werBatch = Math.round(r.cells.wer.s * 100) / 100;
      }
      if (typeof r.cells.endpoint?.s === 'number' && Number.isFinite(r.cells.endpoint.s)) {
        metrics.endpoint = Math.round(r.cells.endpoint.s);
      }
      if (typeof r.cells.ttft?.s === 'number' && Number.isFinite(r.cells.ttft.s)) {
        metrics.ttft = Math.round(r.cells.ttft.s);
      }
      if (typeof r.cells.cost?.s === 'number' && Number.isFinite(r.cells.cost.s)) {
        metrics.costPerMin = Number(r.cells.cost.s.toPrecision(4));
      }
      const label = r.model.toLowerCase().startsWith(r.provider.toLowerCase()) ? r.model : `${r.provider} ${r.model}`;
      const date = conv.measured ?? r.measuredStream ?? r.measured;
      return {
        model: label,
        score: Math.round(conv.s! * 100) / 100,
        ...(date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { date } : {}),
        ...(ci ? { low: Number(ci[1]), high: Number(ci[2]) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      };
    });
  },
};

export default board;
