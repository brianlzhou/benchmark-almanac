import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-short.3.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2412.18377';

export default {
  benchmark: 'chai-tea',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CHAI-TEA (NAACL 2025, Table 4), licensed under CC BY 4.0.',
  parts: {
    saved1_oasst: { name: 'saved@1 OpenAssistant (Best)', group: 'Best Config', unit: 'score', better: 'higher' },
    saved1_sharegpt: { name: 'saved@1 ShareGPT (Best)', group: 'Best Config', unit: 'score', better: 'higher' },
    acc1_avg: { name: 'Acceptance Rate@1 (Best)', group: 'Best Config', unit: 'score', better: 'higher' },
    saved3_avg: { name: 'saved@3 (Best)', group: 'Best Config', unit: 'score', better: 'higher' },
    acc3_avg: { name: 'Acceptance Rate@3 (Best)', group: 'Best Config', unit: 'score', better: 'higher' },
    saved_kmax_avg: { name: 'saved@kmax (Best)', group: 'Best Config', unit: 'score', better: 'higher' },
    acc_kmax_avg: { name: 'Acceptance Rate@kmax (Best)', group: 'Best Config', unit: 'score', better: 'higher' },
    fast_saved1_avg: { name: 'saved@1 (Fast)', group: 'Fast Config', unit: 'score', better: 'higher' },
    fast_acc1_avg: { name: 'Acceptance Rate@1 (Fast)', group: 'Fast Config', unit: 'score', better: 'higher' },
  },
  stats: {
    latency_mean_ms: { name: 'Mean Latency (Best)', unit: 'ms', better: 'lower' },
    latency_p90_ms: { name: 'P90 Latency (Best)', unit: 'ms', better: 'lower' },
    fast_latency_mean_ms: { name: 'Mean Latency (Fast)', unit: 'ms', better: 'lower' },
  },
  headline:
    'Mean saved@1 score averaging OpenAssistant and ShareGPT chatbot autocompletion datasets under the quality-optimized (best) configuration in Table 4 of the CHAI-TEA paper (NAACL 2025), with fast-configuration saved@1 and acceptance rate in parts and dataset-averaged latencies (ms) in stats. Higher is better. Undated Mistral-7B and Zephyr-7B checkpoints are guarded.',
  aliases: {
    'Gemma-7B': 'gemma-7b',
    'Phi-3 (3.8B)': 'phi-3-mini-3-8b',
    'SmolLM-1.7B': 'smollm-1-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /saved@1\s+acc\. rate@1/i, /Table 4:/i, 5000);
    const store = new Map<string, { best?: number[][]; fast?: number[][] }>();
    let currentModel = '';

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.*?)\s+(best|fast)\s+(.+)$/);
      if (!m) continue;
      if (m[1].trim()) currentModel = m[1].trim();
      if (!currentModel || /^Average$/i.test(currentModel)) continue;
      const cfg = m[2] as 'best' | 'fast';
      const pairs = [...m[3].matchAll(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/g)].map((pm) => [
        Number(pm[1]),
        Number(pm[2]),
      ]);
      if (pairs.length !== 8) continue;
      const model = /^Zephyr-7B$/i.test(currentModel)
        ? 'Zephyr-7B (snapshot unspecified)'
        : guardSnapshot(currentModel);
      if (!store.has(model)) store.set(model, {});
      store.get(model)![cfg] = pairs;
    }

    const avgPair = (p: number[]) => round((p[0] + p[1]) / 2, 2);
    const rows: LeaderboardRow[] = [];
    for (const [model, cfg] of store) {
      if (!cfg.best || !cfg.fast) continue;
      const b = cfg.best;
      const f = cfg.fast;
      rows.push({
        model,
        score: avgPair(b[0]),
        metrics: {
          saved1_oasst: b[0][0],
          saved1_sharegpt: b[0][1],
          acc1_avg: avgPair(b[1]),
          saved3_avg: avgPair(b[2]),
          acc3_avg: avgPair(b[3]),
          saved_kmax_avg: avgPair(b[4]),
          acc_kmax_avg: avgPair(b[5]),
          fast_saved1_avg: avgPair(f[0]),
          fast_acc1_avg: avgPair(f[1]),
          latency_mean_ms: avgPair(b[6]),
          latency_p90_ms: avgPair(b[7]),
          fast_latency_mean_ms: avgPair(f[6]),
        },
      });
    }
    if (rows.length !== 9) throw new Error(`chai-tea: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
