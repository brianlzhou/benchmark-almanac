// SOL-ExecBench (NVIDIA Research): CUDA kernel optimization across 235 workloads on B200 GPUs.
// Reads the four B200 v1.1 collection leaderboards (L1, L2, Quantization, FlashInfer-Bench) from NVIDIA's public API.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://research.nvidia.com/benchmarks/sol-execbench';
const BASE = 'https://research.nvidia.com/benchmarks/sol-execbench/api/leaderboard/collection';

const COLLECTIONS: { id: number; key: string; name: string }[] = [
  { id: 1, key: 'l1', name: 'L1 - Single Operations' },
  { id: 2, key: 'l2', name: 'L2 - Fused Operations' },
  { id: 3, key: 'quant', name: 'Quantization' },
  { id: 4, key: 'flashinferBench', name: 'FlashInfer-Bench' },
];

interface Ranking {
  rank?: number | null;
  is_reference?: boolean;
  username?: string;
  sol_score?: number;
  solved_count?: number;
  fast_1_count?: number;
  avg_speedup?: number;
  submitted_at?: string;
}

const board: Leaderboard = {
  benchmark: 'sol-execbench',
  url: PAGE,
  feed: `${BASE}/{1..4}/B200?evaluation_stack_version=v1.1`,
  terms: 'NVIDIA Research publishes these results. We paused updates while we check permission for automated reads under section 3 of https://www.nvidia.com/en-us/about-nvidia/terms-of-service/.',
  headline: 'NVIDIA ranks four B200 kernel collections separately (L1, L2, Quantization, FlashInfer-Bench), so the headline is each submitter\'s plain mean SOL score across the collections they entered.',
  parts: Object.fromEntries(COLLECTIONS.map((c) => [c.key, { name: c.name, group: 'Collection' }])),
  stats: {
    solvedCount: { name: 'Solved kernels', unit: 'count', better: 'higher' },
    fast1Count: { name: 'Fast-1 workloads', unit: 'count', better: 'higher' },
    avgSpeedup: { name: 'Mean speedup', unit: 'speedup', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const byUser = new Map<string, { metrics: Record<string, number>; solved: number; fast1: number; speedups: number[]; date?: string }>();
    for (const c of COLLECTIONS) {
      const payload = await fetchJson<{ data?: { rankings?: Ranking[] } }>(`${BASE}/${c.id}/B200?evaluation_stack_version=v1.1`);
      const rankings = payload.data?.rankings ?? [];
      if (rankings.length < 10) throw new Error(`SOL-ExecBench collection ${c.id} incomplete`);
      for (const r of rankings) {
        if (r.is_reference || r.rank == null) continue;
        const user = r.username?.trim();
        if (!user || typeof r.sol_score !== 'number' || !Number.isFinite(r.sol_score)) continue;
        const entry = byUser.get(user) ?? { metrics: {}, solved: 0, fast1: 0, speedups: [] };
        entry.metrics[c.key] = Number(r.sol_score.toFixed(6));
        if (typeof r.solved_count === 'number') entry.solved += r.solved_count;
        if (typeof r.fast_1_count === 'number') entry.fast1 += r.fast_1_count;
        if (typeof r.avg_speedup === 'number' && Number.isFinite(r.avg_speedup)) entry.speedups.push(r.avg_speedup);
        const d = r.submitted_at?.slice(0, 10);
        if (d && (!entry.date || d > entry.date)) entry.date = d;
        byUser.set(user, entry);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [user, e] of byUser) {
      const scores = Object.values(e.metrics);
      if (!scores.length) continue;
      const metrics: Record<string, number> = { ...e.metrics, solvedCount: e.solved, fast1Count: e.fast1 };
      if (e.speedups.length) metrics.avgSpeedup = Number((e.speedups.reduce((a, b) => a + b, 0) / e.speedups.length).toFixed(3));
      rows.push({
        model: user,
        submitter: user,
        setting: 'B200, v1.1',
        date: e.date,
        score: Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(6)),
        metrics,
      });
    }
    if (rows.length < 100) throw new Error(`SOL-ExecBench: only ${rows.length} submitters`);
    return rows;
  },
};

export default board;
