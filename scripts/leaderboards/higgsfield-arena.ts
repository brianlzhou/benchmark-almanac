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
  credits_per_generation?: number | null;
  price_settings?: { resolution?: string; duration?: string } | null;
  week_ago?: { rating: number; win_rate: number; rank: number } | null;
}

interface HiggsFeed {
  category: string;
  pricing?: { unit?: string } | null;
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
    creditsPerGeneration: {
      name: 'Higgsfield credits per generation', unit: 'score', better: 'lower',
      note: 'Higgsfield quotes credits for a generation. Resolution and clip duration vary and may be unspecified.',
    },
    priceHeight: { name: 'Priced resolution in vertical pixels', unit: 'count' },
    priceSeconds: { name: 'Priced clip length', unit: 'seconds' },
    priorElo: { name: 'Elo one week earlier', unit: 'elo', better: 'higher' },
    priorWinRate: { name: 'Win rate one week earlier', unit: '%', better: 'higher' },
    priorRank: { name: 'Rank one week earlier', unit: 'count', better: 'lower' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<HiggsFeed>(FEED);
    if (data.category !== 'video' || !Array.isArray(data.models)) throw new Error('Higgsfield: expected video leaderboard');
    const updated = toIsoDay(data.updated_at);
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const m of data.models ?? []) {
      if (m.hidden || !m.name || typeof m.rating !== 'number' || !Number.isFinite(m.rating)) continue;
      const model = guardModelSnapshot(m.name);
      if (seen.has(model)) throw new Error('Higgsfield: repeated model');
      seen.add(model);
      const metrics: Record<string, number> = {};
      if (typeof m.win_rate === 'number' && Number.isFinite(m.win_rate)) metrics.winRate = m.win_rate * 100;

      // Credits are platform units, not a US dollar cost. Price settings describe the
      // quoted generation, not the conditions of every video in the preference test.
      const credits = m.credits_per_generation;
      if (credits != null) {
        if (data.pricing?.unit !== 'credits') throw new Error('Higgsfield: missing or changed price unit');
        if (!Number.isFinite(credits) || credits < 0) throw new Error('Higgsfield: invalid credits');
        metrics.creditsPerGeneration = credits;
        const { resolution, duration } = m.price_settings ?? {};
        if (resolution != null) {
          if (!/^[1-9]\d{2,3}p$/.test(resolution)) throw new Error('Higgsfield: unexpected resolution');
          metrics.priceHeight = Number(resolution.slice(0, -1));
        }
        if (duration != null) {
          if (!/^\d+(?:\.\d+)?$/.test(duration) || !Number.isFinite(Number(duration)) || Number(duration) <= 0)
            throw new Error('Higgsfield: invalid clip length');
          metrics.priceSeconds = Number(duration);
        }
      }
      if (m.week_ago) {
        const { rating, win_rate, rank } = m.week_ago;
        if (!Number.isFinite(rating) || !Number.isFinite(win_rate) || win_rate < 0 || win_rate > 1 ||
            !Number.isInteger(rank) || rank < 1) throw new Error('Higgsfield: invalid previous week');
        metrics.priorElo = rating;
        metrics.priorWinRate = win_rate * 100;
        metrics.priorRank = rank;
      }

      rows.push({
        model,
        score: m.rating,
        ...(updated ? { date: updated } : {}),
        ...(typeof m.votes === 'number' && m.votes > 0 ? { trials: Math.round(m.votes) } : {}),
        ...(typeof m.ci_low === 'number' && typeof m.ci_high === 'number' && m.ci_low < m.ci_high ? { low: m.ci_low, high: m.ci_high } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('Higgsfield: no visible video results');
    return rows;
  },
};

export default board;
