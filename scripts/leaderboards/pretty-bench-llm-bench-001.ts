// Pretty Bench LLM Bench 001 (X Girls): blind pairwise votes on which caption people would post for the same image
// and brief. Reads the public read-only JSON endpoint documented in https://prettybench.org/api/v1/openapi.json.
// The board names each entry with its reasoning effort ("GPT-5.6 Sol High"), which goes in the row's setting.
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const FEED = 'https://prettybench.org/api/v1/benchmarks/caption-bench-001/leaderboard';

interface PrettyBenchRanking {
  modelId?: string;
  name?: string;
  elo?: number;
  winRate?: number;
  comparisons?: number;
}

interface PrettyBenchResponse {
  resultsUpdatedAt?: string;
  rankings?: PrettyBenchRanking[];
}

const board: Leaderboard = {
  benchmark: 'pretty-bench-llm-bench-001',
  url: 'https://prettybench.org/llm-bench/results',
  feed: FEED,
  terms:
    'Pretty Bench provides a public read-only API and allows quoting published ranks and scores with credit, the study link, the track and the check date.',
  stats: {
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    comparisons: { name: 'Comparisons', unit: 'count', note: 'Resolved blind pairwise comparisons involving the model.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = JSON.parse(await fetchText(FEED)) as PrettyBenchResponse;
    if (!Array.isArray(data.rankings) || !data.rankings.length) {
      throw new Error('Pretty Bench LLM Bench 001: no rankings returned');
    }
    const date = typeof data.resultsUpdatedAt === 'string' && /^\d{4}-\d{2}-\d{2}/.test(data.resultsUpdatedAt)
      ? data.resultsUpdatedAt.slice(0, 10)
      : undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of data.rankings) {
      if (!r.name || typeof r.elo !== 'number' || !Number.isFinite(r.elo)) continue;
      const effort = r.name.match(/^(.+) (minimal|low|medium|high|xhigh|max)$/i);
      const metrics: Record<string, number> = {};
      if (typeof r.winRate === 'number' && Number.isFinite(r.winRate)) {
        metrics.winRate = Math.round(r.winRate * 1000) / 10;
      }
      if (typeof r.comparisons === 'number' && Number.isFinite(r.comparisons)) {
        metrics.comparisons = Math.round(r.comparisons);
      }
      rows.push({
        model: effort ? effort[1] : r.name,
        score: r.elo,
        ...(effort ? { setting: effort[2].toLowerCase() } : {}),
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
        ...(r.modelId ? { link: `https://prettybench.org/models/${r.modelId}` } : {}),
      });
    }
    return rows;
  },
};

export default board;
