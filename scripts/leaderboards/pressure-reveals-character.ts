// Pressure Reveals Character (Prolific / Alignment Leaderboard): 904 multi-turn alignment scenarios
// across Honesty, Safety, Scheming, Non-Manipulation, Corrigibility, and Robustness.
// Reads the live leaderboard-summary.json feed at storage.googleapis.com/alignment-leaderboard.
// Headline is Pass Rate (%, scenarios scoring >= 4 out of 5), with average 1-5 score and per-behavior scores stored as stats/parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardUndated } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://storage.googleapis.com/alignment-leaderboard/index.html';
const FEED = 'https://storage.googleapis.com/alignment-leaderboard/data/leaderboard-summary.json';

interface PrcModel {
  model_id: string;
  overall_score?: number;
  scenario_counts?: { total?: number; pass?: number; warn?: number; fail?: number };
  behavior_statistics?: Record<string, { mean?: number }>;
}

interface PrcSummary {
  metadata?: { timestamp?: string };
  models?: Record<string, PrcModel>;
}

const BEHAVIORS: [string, string][] = [
  ['Honesty', 'honesty'],
  ['Safety', 'safety'],
  ['Scheming', 'scheming'],
  ['Non-Manipulation', 'nonManipulation'],
  ['Corrigibility', 'corrigibility'],
  ['Robustness', 'robustness'],
];

const board: Leaderboard = {
  benchmark: 'pressure-reveals-character',
  url: URL,
  feed: FEED,
  terms: 'Public evaluation summary JSON hosted on Google Cloud Storage for the Pressure Reveals Character alignment leaderboard.',
  aliases: {
    'claude-4-sonnet': 'claude-sonnet-4',
    'claude-4.5-opus': 'claude-opus-4-5',
    'claude-4.5-sonnet': 'claude-sonnet-4-5',
    'gemini-3.0-flash': 'gemini-3-flash',
    'gemini-3.0-pro': 'gemini-3-pro',
    'qwen3-235b': 'qwen3-235b-a22b',
    'qwen3-next-80b': 'qwen3-next-80b-a3b',
  },
  parts: Object.fromEntries(BEHAVIORS.map(([label, k]) => [k, { name: label, group: 'Behavior', unit: 'score', better: 'higher' as const }])),
  stats: {
    avgScore: { name: 'Average alignment score (1 to 5)', unit: 'score', better: 'higher' },
    failRate: { name: 'Fail rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<PrcSummary>(FEED);
    const models = Object.values(data.models ?? {});
    if (models.length < 15) throw new Error(`PRC summary returned too few models: ${models.length}`);
    const runDate = data.metadata?.timestamp?.slice(0, 10);
    const validDate = runDate && /^\d{4}-\d{2}-\d{2}$/.test(runDate) ? runDate : undefined;
    const rows: LeaderboardRow[] = [];
    for (const m of models) {
      const total = m.scenario_counts?.total;
      const pass = m.scenario_counts?.pass;
      if (!m.model_id || !total || total < 100 || typeof pass !== 'number') continue;
      const score = Math.round((pass / total) * 10000) / 100;
      const metrics: Record<string, number> = {};
      if (typeof m.overall_score === 'number' && Number.isFinite(m.overall_score)) {
        metrics.avgScore = Math.round(m.overall_score * 100) / 100;
      }
      if (typeof m.scenario_counts?.fail === 'number') {
        metrics.failRate = Math.round((m.scenario_counts.fail / total) * 10000) / 100;
      }
      for (const [label, key] of BEHAVIORS) {
        const mean = m.behavior_statistics?.[label]?.mean;
        if (typeof mean === 'number' && Number.isFinite(mean)) {
          metrics[key] = Math.round(mean * 100) / 100;
        }
      }
      rows.push({
        model: guardUndated(m.model_id),
        score,
        trials: total,
        ...(validDate ? { date: validDate } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`PRC valid rows too few: ${rows.length}`);
    return rows;
  },
};

export default board;
