// VectorBench publishes decimal ratings and intervals in the API. The profile pages round them.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://vectorbench.ai/leaderboard';
const FEED = 'https://vectorbench.ai/api/leaderboard';

interface VectorModel {
  id: string;
  name: string;
  efforts: string[];
  rating: number;
  low: number;
  high: number;
  rank?: number | null;
  provisional: boolean;
  votes: number;
  wins: number;
  losses: number;
  ties: number;
}

interface VectorBoard {
  updatedAt: string;
  votes: number;
  method: { model: string; scale: number; base: number; center: number; interval: number };
  models: VectorModel[];
}

const count = (x: number) => Number.isSafeInteger(x) && x >= 0;

const board: Leaderboard = {
  benchmark: 'vectorbench',
  url: PAGE,
  feed: FEED,
  terms: 'VectorBench allows quoting leaderboard results with credit (https://vectorbench.ai/terms). Read only the aggregate standings, never individual votes or artwork.',
  stats: {
    rank: { name: 'Published rank', unit: 'count', better: 'lower', note: 'One plus the number of models whose entire 95% interval is above this model’s interval.' },
    votes: { name: 'Votes', unit: 'count' },
    wins: { name: 'Wins', unit: 'count' },
    losses: { name: 'Losses', unit: 'count' },
    ties: { name: 'Ties', unit: 'count', note: 'Voters chose both good or both bad.' },
    winRate: { name: 'Win rate', unit: '%', better: 'higher', note: 'Each tie counts as half a win.' },
  },
  exactMetrics: ['votes', 'wins', 'losses', 'ties'],
  async fetch(): Promise<LeaderboardRow[]> {
    const { models, method, updatedAt, votes } = await fetchJson<VectorBoard>(FEED, { redirect: 'error', credentials: 'omit' });
    if (!Array.isArray(models) || models.length < 10) throw new Error('VectorBench has fewer than 10 rows');
    if (method?.model !== 'bradley-terry' || method.scale !== 400 || method.base !== 10 || method.center !== 1000 || method.interval !== 0.95)
      throw new Error('VectorBench changed its rating method or interval');
    const date = updatedAt?.match(/^(\d{4}-\d{2}-\d{2})T/)?.[1];
    if (!date || !Number.isFinite(Date.parse(updatedAt)) || new Date(updatedAt).toISOString().slice(0, 10) !== date)
      throw new Error('Invalid VectorBench update date');

    const ids = new Set<string>(), names = new Set<string>();
    let won = 0, lost = 0, even = 0;
    const rows = models.map((m): LeaderboardRow => {
      const model = typeof m.name === 'string' ? guardAmbiguousModel(m.name, date) : '';
      // Profile paths use the feed ID verbatim, including periods in GPT model versions.
      if (!model || typeof m.id !== 'string' || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*$/.test(m.id) || ids.has(m.id) || names.has(model))
        throw new Error('Invalid or duplicate VectorBench model');
      ids.add(m.id);
      names.add(model);
      if (![m.rating, m.low, m.high].every(Number.isFinite) || m.low > m.rating || m.rating > m.high || m.low === m.high)
        throw new Error(`Invalid VectorBench interval for ${model}`);
      if (![m.votes, m.wins, m.losses, m.ties].every(count) || m.votes !== m.wins + m.losses + m.ties)
        throw new Error(`Invalid VectorBench vote counts for ${model}`);
      if (!Array.isArray(m.efforts) || m.efforts.some(e => typeof e !== 'string' || !e.trim()))
        throw new Error(`Invalid VectorBench settings for ${model}`);
      won += m.wins;
      lost += m.losses;
      even += m.ties;
      const metrics: Record<string, number> = { votes: m.votes, wins: m.wins, losses: m.losses, ties: m.ties };
      // Ranks can repeat and skip numbers. Models awaiting enough votes have no published rank.
      if (typeof m.provisional !== 'boolean') throw new Error(`Missing VectorBench rank status for ${model}`);
      if (!m.provisional) {
        if (m.rank == null || !count(m.rank) || !m.rank || m.rank > models.length)
          throw new Error(`Invalid VectorBench rank for ${model}`);
        metrics.rank = m.rank;
      }
      if (m.votes) metrics.winRate = Number((((m.wins + 0.5 * m.ties) / m.votes) * 100).toFixed(1));
      return {
        model, score: m.rating, date, low: m.low, high: m.high, metrics,
        link: `https://vectorbench.ai/models/${m.id}`,
        ...(m.efforts.length ? { setting: m.efforts.join(', ') } : {}),
      };
    });
    // Each decisive comparison is one win and one loss. Each tied comparison appears on both rows.
    if (!count(votes) || won !== lost || even % 2 || won + even / 2 !== votes)
      throw new Error('VectorBench totals disagree with the published votes');
    return rows;
  },
};

export default board;
