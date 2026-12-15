// Agronomy AI Arena: crowd-voted pairwise agronomy Q&A arena (agronomyarena.com).
// The leaderboard page fetches /stats directly, returning Bradley-Terry arena ratings (bt_score)
// and vote counts per model.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://agronomyarena.com/stats';

interface StatsResponse {
  total_questions?: number;
  total_ratings?: number;
  model_stats?: {
    model_id?: string;
    model_name?: string;
    bt_score?: number;
    price?: number | null;
    total_votes?: number;
  }[];
}

const UNDATED = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]turbo)?|gpt[- ]?3[.]5[- ]?turbo|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2)$/i;

const board: Leaderboard = {
  benchmark: 'agronomy-ai-arena',
  url: 'https://agronomyarena.com/leaderboard',
  feed: FEED,
  terms: 'Public JSON statistics endpoint behind agronomyarena.com/leaderboard; robots.txt returns 404 and the site states no reuse restrictions.',
  stats: {
    votes: { name: 'Total votes', unit: 'count', better: 'higher' },
    priceOut: { name: 'Output price per million tokens', unit: 'usd-per-mtok', better: 'lower' },
  },
  aliases: {
    'mistralai/mistral-large-4-0': 'mistral-large-4',
    'google/gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<StatsResponse>(FEED);
    if (!Array.isArray(data.model_stats) || !data.model_stats.length) throw new Error('Agronomy AI Arena stats missing');
    const rows: LeaderboardRow[] = [];
    for (const m of data.model_stats) {
      if (typeof m.bt_score !== 'number' || !Number.isFinite(m.bt_score) || m.bt_score <= 0) continue;
      if (typeof m.total_votes === 'number' && m.total_votes <= 0) continue;
      const rawName = (m.model_id || m.model_name || '').trim();
      if (!rawName) continue;
      const bare = rawName.replace(/^[^/]+\//, '');
      const model = UNDATED.test(bare) ? `${bare} (snapshot unspecified)` : rawName;
      const metrics: Record<string, number> = {};
      if (typeof m.total_votes === 'number' && Number.isFinite(m.total_votes)) metrics.votes = m.total_votes;
      if (typeof m.price === 'number' && Number.isFinite(m.price) && m.price > 0) metrics.priceOut = m.price;
      rows.push({
        model,
        score: m.bt_score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('Agronomy AI Arena returned no valid rows');
    return rows;
  },
};
export default board;
