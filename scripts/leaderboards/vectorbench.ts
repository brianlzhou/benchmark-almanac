// VectorBench: human-voted SVG generation Bradley-Terry Elo leaderboard.
// Uses vectorbench.ai/api/leaderboard, which robots.txt explicitly permits (Allow: /api/leaderboard).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://vectorbench.ai/leaderboard';
const FEED = 'https://vectorbench.ai/api/leaderboard';

interface VectorModel {
  name?: string;
  efforts?: string[];
  rating?: number;
  low?: number;
  high?: number;
  votes?: number;
  wins?: number;
  losses?: number;
  ties?: number;
}

const board: Leaderboard = {
  benchmark: 'vectorbench',
  url: PAGE,
  feed: FEED,
  terms: 'Public API explicitly permitted by vectorbench.ai/robots.txt (Allow: /api/leaderboard; Content-Signal: search=yes, ai-input=yes).',
  stats: {
    votes: { name: 'Votes', unit: 'count' },
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ updatedAt?: string; models?: VectorModel[] }>(FEED);
    const models = data.models ?? [];
    if (!models.length) throw new Error('VectorBench /api/leaderboard has no models');
    const date = data.updatedAt?.match(/^(\d{4}-\d{2}-\d{2})/)?.[1];
    const rows: LeaderboardRow[] = [];
    for (const m of models) {
      const rawModel = m.name?.trim();
      const score = m.rating;
      if (!rawModel || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      if (typeof m.votes === 'number' && m.votes > 0) {
        metrics.votes = m.votes;
        if (typeof m.wins === 'number') {
          const ties = typeof m.ties === 'number' ? m.ties : 0;
          metrics.winRate = Number((((m.wins + 0.5 * ties) / m.votes) * 100).toFixed(1));
        }
      }
      const setting = m.efforts?.length ? m.efforts.join(', ') : undefined;
      rows.push({
        model: guardAmbiguousModel(rawModel, date),
        score,
        ...(date ? { date } : {}),
        ...(setting ? { setting } : {}),
        ...(typeof m.low === 'number' && typeof m.high === 'number' ? { low: m.low, high: m.high } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`VectorBench has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
