// Higgsfield Arena: blind human pairwise video generation Elo leaderboard from fnf-api-gw.higgsfield.ai.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardModelSnapshot, toIsoDay } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://higgsfield.ai/arena';
const FEED = 'https://fnf-api-gw.higgsfield.ai/fnf-arena/leaderboard?category=video';

interface HiggsModel {
  id: string;
  name: string;
  provider?: string;
  rating: number;
  ci_low?: number | null;
  ci_high?: number | null;
  win_rate?: number | null;
  votes?: number | null;
  hidden?: boolean;
}

interface HiggsFeed {
  updated_at?: string;
  models: HiggsModel[];
}

const board: Leaderboard = {
  benchmark: 'higgsfield-arena',
  url: URL,
  feed: FEED,
  terms: 'Higgsfield publishes this public Arena leaderboard API with no robots.txt restrictions on /arena or the API host. Their site terms apply.',
  headline: 'Blind human pairwise preference Elo on the flagship video generation arena track.',
  aliases: {
    'Seedance 2.5': 'dreamina-seedance-2-5',
  },
  stats: {
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<HiggsFeed>(FEED);
    const updated = toIsoDay(data.updated_at);
    const rows: LeaderboardRow[] = [];
    for (const m of data.models ?? []) {
      if (m.hidden || !m.name || typeof m.rating !== 'number' || !Number.isFinite(m.rating)) continue;
      const metrics: Record<string, number> = {};
      if (typeof m.win_rate === 'number' && Number.isFinite(m.win_rate)) metrics.winRate = m.win_rate * 100;

      rows.push({
        model: guardModelSnapshot(m.name),
        score: m.rating,
        ...(updated ? { date: updated } : {}),
        ...(typeof m.votes === 'number' && m.votes > 0 ? { trials: Math.round(m.votes) } : {}),
        ...(typeof m.ci_low === 'number' && typeof m.ci_high === 'number' && m.ci_low < m.ci_high ? { low: m.ci_low, high: m.ci_high } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
