// AI4D Malawi News Classification Challenge (Zindi): Chichewa news classification across 19 categories.
// Reads the final private accuracy scores from Zindi's public competition participations API (fraction × 100 for %).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://zindi.world/competitions/ai4d-malawi-news-classification-challenge/leaderboard';
const FEED = 'https://api.zindi.world/v1/competitions/ai4d-malawi-news-classification-challenge/participations?per_page=1000&page=0';

interface Participation {
  best_private_score?: number | null;
  best_public_score?: number | null;
  best_private_submitted_at?: string | null;
  submission_count?: number | null;
  private_rank?: number | null;
  team?: { title?: string | null } | null;
  user?: { username?: string | null } | null;
}

const board: Leaderboard = {
  benchmark: 'ai4d-malawi-news-classification',
  url: PAGE,
  feed: FEED,
  terms: 'Zindi public competition participations API; Zindi Terms of Use apply.',
  stats: {
    publicScore: { name: 'Public leaderboard accuracy', unit: '%', better: 'higher' },
    submissions: { name: 'Submissions', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const payload = await fetchJson<{ data?: Participation[] }>(FEED);
    const items = payload.data ?? [];
    if (items.length < 200) throw new Error(`AI4D Malawi News: only ${items.length} participations`);
    const rows: LeaderboardRow[] = [];
    for (const p of items) {
      if (typeof p.best_private_score !== 'number' || !Number.isFinite(p.best_private_score)) continue;
      const name = p.team?.title?.trim() || p.user?.username?.trim();
      if (!name) continue;
      const metrics: Record<string, number> = {};
      if (typeof p.best_public_score === 'number' && Number.isFinite(p.best_public_score)) {
        metrics.publicScore = Number((p.best_public_score * 100).toFixed(4));
      }
      if (typeof p.submission_count === 'number' && p.submission_count > 0) metrics.submissions = p.submission_count;
      rows.push({
        model: name,
        submitter: name,
        score: Number((p.best_private_score * 100).toFixed(4)),
        date: p.best_private_submitted_at?.slice(0, 10),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 250) throw new Error(`AI4D Malawi News: only ${rows.length} scored rows`);
    return rows;
  },
};

export default board;
