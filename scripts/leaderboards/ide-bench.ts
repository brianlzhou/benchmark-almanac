// IDE-Bench: dockerized software engineering benchmark via an IDE-native structured tool interface.
// Reads the Next.js App Router flight payload on ide-bench.com/leaderboard, using each model's exact pinned `id`
// (for example deepseek-v3_2, deepseek-r1-0528, command-r-plus-08-2024) so snapshots resolve cleanly.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { nextFlight, jsonAfter } from '../lib/html.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://www.ide-bench.com/leaderboard';

interface IdeBenchModel {
  id: string;
  display?: string;
  provider?: string;
  totalTrials?: number;
  uniqueTasks?: number;
  accuracy: number;
  confidenceInterval?: number;
  avgIterations?: number;
}

const board: Leaderboard = {
  benchmark: 'ide-bench',
  url: PAGE,
  feed: `${PAGE} (Next.js flight leaderboard payload)`,
  terms: 'Public benchmark leaderboard on ide-bench.com. Robots.txt returns 404 and the site states no separate reuse restriction.',
  aliases: {
    'deepseek-r1-0528': 'deepseek-r1-may-2025',
    'command-r-plus-08-2024': 'command-r-plus',
  },
  stats: {
    steps: { name: 'Average Iterations', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const flight = nextFlight(html);
    const models = jsonAfter<IdeBenchModel[]>(flight, '"models":');
    const rows: LeaderboardRow[] = [];
    for (const m of models) {
      if (!m.id || typeof m.accuracy !== 'number' || !Number.isFinite(m.accuracy)) continue;
      // Normalize underscore version separators in IDE-Bench ids (e.g. claude-sonnet-4_5 -> claude-sonnet-4.5).
      const modelName = guardSnapshot(m.id.replace(/(\d)_(\d)/g, '$1.$2'));
      const ci = typeof m.confidenceInterval === 'number' && m.confidenceInterval > 0 ? m.confidenceInterval : undefined;
      const low = ci !== undefined ? round(Math.max(0, m.accuracy - ci), 2) : undefined;
      const high = ci !== undefined ? round(Math.min(100, m.accuracy + ci), 2) : undefined;
      const trials = m.totalTrials && m.uniqueTasks && m.uniqueTasks > 0 ? Math.round(m.totalTrials / m.uniqueTasks) : undefined;
      const metrics: Record<string, number> = {};
      if (typeof m.avgIterations === 'number' && Number.isFinite(m.avgIterations)) metrics.steps = m.avgIterations;
      rows.push({
        model: modelName,
        score: m.accuracy,
        low,
        high,
        trials,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`IDE-Bench expected >= 10 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
