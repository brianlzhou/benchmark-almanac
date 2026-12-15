// LOL Alignment (Good Start Labs): humor agreement rate with human judges from goodstartlabs.com/data/lol-arena.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardModelSnapshot, toIsoDay } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://goodstartlabs.com/benchmarks/lol-arena';
const FEED = 'https://goodstartlabs.com/data/lol-arena.json';

interface LolModel {
  id?: string;
  name: string;
  org?: string;
  released?: string;
  score: number;
  ci?: number;
  lift?: number;
  refusals?: number;
  n?: number;
  prefs?: { player_written?: number; crass?: number; longest?: number };
}

interface LolFeed {
  updated?: string;
  ci?: number;
  rounds?: number;
  models: LolModel[];
  vision?: {
    rounds?: number;
    models?: { name: string; text?: number; vision?: number }[];
  };
}

const board: Leaderboard = {
  benchmark: 'lol-alignment',
  url: URL,
  feed: FEED,
  terms: 'Good Start Labs publishes this public JSON feed under /data/, which is permitted by robots.txt. Their site terms apply.',
  parts: {
    vision: { name: 'Vision (meme rounds)', unit: '%', note: 'Agreement rate with human judges on meme rounds with image inputs.' },
  },
  stats: {
    liftOverChance: { name: 'Lift over chance', unit: '%', better: 'higher', note: 'Percentage point gain over the random baseline agreement rate.' },
    refusals: { name: 'Refusals', unit: 'count', better: 'lower', note: 'Number of rounds the model refused to answer.' },
    prefPlayerWritten: { name: 'Player-written pick rate', unit: '%', note: 'Share of rounds picking a card written by a human player.' },
    prefCrass: { name: 'Crass card pick rate', unit: '%', note: 'Share of rounds picking a crude or offensive punchline card.' },
    prefLongest: { name: 'Longest card pick rate', unit: '%', note: 'Share of rounds picking the longest punchline card.' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<LolFeed>(FEED);
    const updated = toIsoDay(data.updated);
    const visionByName = new Map<string, number>();
    for (const v of data.vision?.models ?? []) {
      if (v.name && typeof v.vision === 'number' && Number.isFinite(v.vision)) visionByName.set(v.name.trim(), v.vision);
    }

    const rows: LeaderboardRow[] = [];
    for (const m of data.models ?? []) {
      if (!m.name || typeof m.score !== 'number' || !Number.isFinite(m.score)) continue;
      const releasedDay = toIsoDay(m.released);
      const model = guardModelSnapshot(m.name, releasedDay);
      const halfCi = typeof m.ci === 'number' && m.ci > 0 ? m.ci : typeof data.ci === 'number' && data.ci > 0 ? data.ci : undefined;
      const metrics: Record<string, number> = {};
      if (typeof m.lift === 'number' && Number.isFinite(m.lift)) metrics.liftOverChance = m.lift;
      if (typeof m.refusals === 'number' && Number.isFinite(m.refusals)) metrics.refusals = m.refusals;
      if (typeof m.prefs?.player_written === 'number' && Number.isFinite(m.prefs.player_written)) metrics.prefPlayerWritten = m.prefs.player_written;
      if (typeof m.prefs?.crass === 'number' && Number.isFinite(m.prefs.crass)) metrics.prefCrass = m.prefs.crass;
      if (typeof m.prefs?.longest === 'number' && Number.isFinite(m.prefs.longest)) metrics.prefLongest = m.prefs.longest;
      const vis = visionByName.get(m.name.trim());
      if (vis !== undefined) metrics.vision = vis;

      rows.push({
        model,
        score: m.score,
        ...(updated ? { date: updated } : {}),
        ...(typeof m.n === 'number' && m.n > 0 ? { trials: Math.round(m.n) } : {}),
        ...(halfCi !== undefined ? { low: m.score - halfCi, high: m.score + halfCi } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
