// MultiNet 2.0 Preview (Manifold Research): interactive 2D switch-gate maze solve rate from multinet.ai.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardModelSnapshot } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://multinet.ai/';
const FEED = 'https://multinet.ai/static/data/v2_r1_results.json';

interface MultinetModel {
  key: string;
  name: string;
  episodes: number;
  solved: number;
  progressMean?: number;
  progressMedian?: number;
  stepsMean?: number;
  coverage?: number;
  noEffectRate?: number;
  medianOutputTokens?: number;
}

interface MultinetFeed {
  models: MultinetModel[];
}

const board: Leaderboard = {
  benchmark: 'multinet-2-preview',
  url: URL,
  feed: FEED,
  terms: 'Manifold Research publishes this public MultiNet 2.0 Preview JSON with no robots.txt restrictions. Their site terms apply.',
  headline: 'Episode solve rate across 50 interactive 2D switch-gate mazes, with goal progress and navigation efficiency reported alongside.',
  stats: {
    progressMean: { name: 'Mean goal progress', unit: '%', better: 'higher', note: 'Mean tile progress score across all 50 maze episodes.' },
    progressMedian: { name: 'Median goal progress', unit: '%', better: 'higher' },
    coverage: { name: 'Map coverage', unit: '%', better: 'higher' },
    steps: { name: 'Mean steps', unit: 'count', better: 'lower' },
    noEffectRate: { name: 'No-effect action rate', unit: '%', better: 'lower', note: 'Share of actions that left agent position and state unchanged.' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<MultinetFeed>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const m of data.models ?? []) {
      if (!m.name || !Number.isFinite(m.solved) || !Number.isFinite(m.episodes) || m.episodes <= 0) continue;
      const metrics: Record<string, number> = {};
      if (typeof m.progressMean === 'number' && Number.isFinite(m.progressMean)) metrics.progressMean = m.progressMean * 100;
      if (typeof m.progressMedian === 'number' && Number.isFinite(m.progressMedian)) metrics.progressMedian = m.progressMedian * 100;
      if (typeof m.coverage === 'number' && Number.isFinite(m.coverage)) metrics.coverage = m.coverage * 100;
      if (typeof m.stepsMean === 'number' && Number.isFinite(m.stepsMean)) metrics.steps = m.stepsMean;
      if (typeof m.noEffectRate === 'number' && Number.isFinite(m.noEffectRate)) metrics.noEffectRate = m.noEffectRate * 100;

      rows.push({
        model: guardModelSnapshot(m.name),
        score: (m.solved / m.episodes) * 100,
        trials: Math.round(m.episodes),
        ...(typeof m.medianOutputTokens === 'number' && m.medianOutputTokens > 0 ? { tokens: m.medianOutputTokens } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
