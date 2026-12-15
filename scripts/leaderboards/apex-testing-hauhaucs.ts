// APEX Testing (HauhauCS): agentic coding Bradley-Terry Elo leaderboard from apex-testing.org/leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAt, nextFlight } from '../lib/html.ts';
import { guardModelSnapshot, toIsoDay } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://www.apex-testing.org/leaderboard';

interface ApexEntry {
  category: string | null;
  difficulty: string | null;
  elo: number;
  matches_played?: number;
  peak_elo?: number;
  updated_at?: string;
  avg_score?: number;
  avg_cost?: number;
  consistency?: number;
  model?: {
    name?: string;
    slug?: string;
    enabled?: boolean;
  };
}

const board: Leaderboard = {
  benchmark: 'apex-testing-hauhaucs',
  url: URL,
  feed: URL,
  terms: 'APEX Testing publishes this public leaderboard page with no robots.txt restrictions. Their site terms apply.',
  costPer: 'task',
  stats: {
    peakElo: { name: 'Peak Elo', unit: 'elo', better: 'higher' },
    avgScore: { name: 'Average score', unit: '%', better: 'higher', note: 'Mean task pass score across the 70 repository engineering tasks.' },
    consistency: { name: 'Consistency', unit: '%', better: 'higher' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const flight = nextFlight(html);
    const marker = flight.indexOf('"peak_elo":');
    if (marker < 0) throw new Error('APEX Testing leaderboard payload not found in page');
    const arrStart = flight.lastIndexOf('[{', marker);
    if (arrStart < 0) throw new Error('APEX Testing array start not found');
    const entries = jsonAt<ApexEntry[]>(flight, arrStart);

    const rows: LeaderboardRow[] = [];
    for (const r of entries) {
      if (r.category !== null || r.difficulty !== null) continue;
      const rawName = r.model?.name?.trim();
      if (!rawName || typeof r.elo !== 'number' || !Number.isFinite(r.elo)) continue;
      const model = guardModelSnapshot(rawName);
      const date = toIsoDay(r.updated_at);
      const metrics: Record<string, number> = {};
      if (typeof r.peak_elo === 'number' && Number.isFinite(r.peak_elo)) metrics.peakElo = r.peak_elo;
      if (typeof r.avg_score === 'number' && Number.isFinite(r.avg_score)) metrics.avgScore = r.avg_score;
      if (typeof r.consistency === 'number' && Number.isFinite(r.consistency)) metrics.consistency = r.consistency;

      rows.push({
        model,
        score: r.elo,
        ...(date ? { date } : {}),
        ...(typeof r.matches_played === 'number' && r.matches_played > 0 ? { trials: Math.round(r.matches_played) } : {}),
        ...(typeof r.avg_cost === 'number' && r.avg_cost > 0 ? { cost: r.avg_cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
