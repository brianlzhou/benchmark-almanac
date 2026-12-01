// MRCR v2 (8-needle) on Context Arena. Uses the 128K cumulative average (cum_avg_128k * 100) for models
// with complete 128K coverage, matching the 128K cumulative average reported by labs for MRCR v2 (8-needle).
// Keeps per-context-bin scores, 1M cumulative average, AUC metrics, average latency, and 128K run cost.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

interface BinMetric {
  avg_score?: number | null;
  total_cost_bin?: number | null;
  is_incomplete?: boolean;
}

interface NeedleEntry {
  model_slug?: string;
  reasoning_mode?: string;
  has_incomplete_bins?: boolean;
  has_incomplete_bins_128k?: boolean;
  has_sufficient_data?: boolean;
  max_context_length?: number | null;
  latest_run_timestamp?: string | null;
  overall_metrics?: {
    cum_avg_128k?: number | null;
    cum_avg_1m?: number | null;
    auc_128k?: number | null;
    auc_1m?: number | null;
    avg_response_time_ms?: number | null;
    total_runs?: number | null;
  };
  bin_metrics?: Record<string, BinMetric>;
}

const URL = 'https://contextarena.ai/?needles=8&showCumAvg=true';
const FEED = 'https://contextarena.ai/api/needle-summary?needles=8';
const BINS_128K = ['8192', '16384', '32768', '65536', '131072'] as const;
const BIN_PARTS: readonly [bin: string, key: string, label: string][] = [
  ['8192', 'bin8k', '8K context'],
  ['16384', 'bin16k', '16K context'],
  ['32768', 'bin32k', '32K context'],
  ['65536', 'bin64k', '64K context'],
  ['131072', 'bin128k', '128K context'],
  ['262144', 'bin256k', '256K context'],
  ['524288', 'bin512k', '512K context'],
  ['1048576', 'bin1m', '1M context'],
];

const board: Leaderboard = {
  benchmark: 'mrcr-v2',
  host: 'Context Arena',
  url: URL,
  feed: FEED,
  terms: 'Context Arena publishes this independently run leaderboard and its API feed. The almanac credits and links Context Arena.',
  headline: 'Cumulative average score (%) up to 128K context on 8-needle MRCR v2 from Context Arena.',
  costPer: 'run',
  aliases: {
    'nvidia/nemotron-3-super-120b-a12b': 'nemotron-3-super',
  },
  parts: {
    cumAvg1m: { name: '1M cumulative average', group: 'Summary' },
    ...Object.fromEntries(BIN_PARTS.map(([, k, label]) => [k, { name: label, group: 'Context length' }])),
  },
  stats: {
    auc128k: { name: '128K area under curve', unit: '%', better: 'higher' },
    auc1m: { name: '1M area under curve', unit: '%', better: 'higher' },
    latency: { name: 'Mean response latency', unit: 'seconds', better: 'lower' },
    maxCtx: { name: 'Max context window', unit: 'tokens', better: 'higher' },
    totalRuns: { name: 'Evaluated samples', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await fetchJson<{ models?: NeedleEntry[] }>(FEED);
    const list = raw.models;
    if (!Array.isArray(list) || !list.length) throw new Error('Context Arena needle-summary feed missing models');

    const rows: LeaderboardRow[] = [];
    for (const r of list) {
      const om = r.overall_metrics;
      if (!r.model_slug || r.has_incomplete_bins_128k || r.has_sufficient_data === false) continue;
      if (typeof om?.cum_avg_128k !== 'number' || !Number.isFinite(om.cum_avg_128k)) continue;
      const setting = r.reasoning_mode ? `8-needle, ${r.reasoning_mode} reasoning` : '8-needle';
      const date = r.latest_run_timestamp?.match(/^(\d{4}-\d{2}-\d{2})/)?.[1];
      const metrics: Record<string, number> = {};
      if (!r.has_incomplete_bins && typeof om.cum_avg_1m === 'number' && Number.isFinite(om.cum_avg_1m)) {
        metrics.cumAvg1m = om.cum_avg_1m * 100;
      }
      if (typeof om.auc_128k === 'number' && Number.isFinite(om.auc_128k)) metrics.auc128k = om.auc_128k * 100;
      if (!r.has_incomplete_bins && typeof om.auc_1m === 'number' && Number.isFinite(om.auc_1m)) metrics.auc1m = om.auc_1m * 100;
      if (typeof om.avg_response_time_ms === 'number' && om.avg_response_time_ms > 0) metrics.latency = om.avg_response_time_ms / 1000;
      if (typeof r.max_context_length === 'number' && r.max_context_length > 0) metrics.maxCtx = r.max_context_length;
      if (typeof om.total_runs === 'number' && om.total_runs > 0) metrics.totalRuns = om.total_runs;
      for (const [bin, key] of BIN_PARTS) {
        const bm = r.bin_metrics?.[bin];
        if (bm && !bm.is_incomplete && typeof bm.avg_score === 'number' && Number.isFinite(bm.avg_score)) {
          metrics[key] = bm.avg_score * 100;
        }
      }
      // Sum evaluated cost across the 128K bins matching the headline score
      let cost128k = 0;
      let haveAllCost = true;
      for (const bin of BINS_128K) {
        const c = r.bin_metrics?.[bin]?.total_cost_bin;
        if (typeof c === 'number' && Number.isFinite(c) && c >= 0) cost128k += c;
        else haveAllCost = false;
      }
      rows.push({
        model: r.model_slug,
        score: om.cum_avg_128k * 100,
        setting,
        ...(date ? { date } : {}),
        ...(haveAllCost && cost128k > 0 ? { cost: Math.round(cost128k * 10000) / 10000 } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 30) throw new Error(`Expected at least 30 MRCR v2 rows on Context Arena, got ${rows.length}`);
    return rows;
  },
};
export default board;
