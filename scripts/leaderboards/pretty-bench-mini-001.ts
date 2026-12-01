// Pretty Bench Mini 001 (X Girls): blind pairwise human-preference rankings of AI-generated studio portraits.
// Reads the public read-only JSON endpoint documented in https://prettybench.org/api/v1/openapi.json.
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const FEED = 'https://prettybench.org/api/v1/benchmarks/mini-001-image/leaderboard';

interface PrettyBenchRanking {
  modelId?: string;
  name?: string;
  provider?: string;
  rank?: number;
  elo?: number;
  winRate?: number;
  comparisons?: number;
}

interface PrettyBenchResponse {
  benchmarkId?: string;
  acceptedVotes?: number;
  resultsUpdatedAt?: string;
  rankings?: PrettyBenchRanking[];
}

const board: Leaderboard = {
  benchmark: 'pretty-bench-mini-001',
  url: 'https://prettybench.org/leaderboard?track=image',
  feed: FEED,
  terms:
    'Pretty Bench provides a public read-only API and allows quoting published ranks and scores with credit, the study link, the track and the check date.',
  aliases: {
    'Grok Imagine Quality': 'grok-imagine-image',
    'Runway Gen-4 Image': 'runway-gen-4',
    'Nano Banana 2 Lite': 'gemini-3-1-flash-lite-image-nano-banana-2-lite',
    'Nano Banana 2.1': 'gemini-nano-banana-2-1',
    'Nano Banana Pro': 'gemini-3-pro-image-preview-nano-banana-pro',
    'FLUX.2 Pro': 'flux-2-pro',
  },
  stats: {
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    comparisons: { name: 'Comparisons', unit: 'count', note: 'Resolved blind pairwise comparisons involving the model.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = JSON.parse(await fetchText(FEED)) as PrettyBenchResponse;
    if (!Array.isArray(data.rankings) || !data.rankings.length) {
      throw new Error('Pretty Bench Mini 001: no rankings returned');
    }
    const date = typeof data.resultsUpdatedAt === 'string' && /^\d{4}-\d{2}-\d{2}/.test(data.resultsUpdatedAt)
      ? data.resultsUpdatedAt.slice(0, 10)
      : undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of data.rankings) {
      if (!r.name || typeof r.elo !== 'number' || !Number.isFinite(r.elo)) continue;
      const metrics: Record<string, number> = {};
      if (typeof r.winRate === 'number' && Number.isFinite(r.winRate)) {
        metrics.winRate = Math.round(r.winRate * 1000) / 10;
      }
      if (typeof r.comparisons === 'number' && Number.isFinite(r.comparisons)) {
        metrics.comparisons = Math.round(r.comparisons);
      }
      rows.push({
        model: r.name,
        score: r.elo,
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
        ...(r.modelId ? { link: `https://prettybench.org/models/${r.modelId}` } : {}),
      });
    }
    return rows;
  },
};

export default board;
