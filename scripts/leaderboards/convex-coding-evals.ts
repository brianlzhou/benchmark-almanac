// Convex Coding Evals: live default "No Guidelines" leaderboard served by Convex's public query API
// (runs:leaderboardScores on fabulous-panther-525.convex.cloud). Keeps the current minted benchmark
// version's pass rates in percent, average per-run USD cost, average duration and 11 category parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const SITE = 'https://www.convex.dev/evals/coding/no-guidelines';
const API = 'https://fabulous-panther-525.convex.cloud/api/query';

interface ConvexRow {
  model: string;
  formattedName: string;
  totalScore: number;
  scores?: Record<string, number>;
  averageRunCostUsd?: number | null;
  averageRunDurationMs?: number | null;
  runCount?: number;
  latestRunTime?: number;
  matchesSelectedBenchmark?: boolean;
}

interface ConvexQueryResponse {
  status: string;
  value?: ConvexRow[];
}

const PARTS: Record<string, { key: string; name: string }> = {
  '000-fundamentals': { key: 'fundamentals', name: 'Fundamentals' },
  '001-data_modeling': { key: 'dataModeling', name: 'Data modeling' },
  '002-queries': { key: 'queries', name: 'Queries' },
  '003-mutations': { key: 'mutations', name: 'Mutations' },
  '004-actions': { key: 'actions', name: 'Actions' },
  '005-idioms': { key: 'idioms', name: 'Idioms' },
  '006-clients': { key: 'clients', name: 'Clients' },
  '007-components': { key: 'components', name: 'Components' },
  '008-vector_search': { key: 'vectorSearch', name: 'Vector search' },
  '009-file_storage': { key: 'fileStorage', name: 'File storage' },
  '010-errors': { key: 'errors', name: 'Error handling' },
};

const round2 = (x: number) => Math.round(x * 100) / 100;

/** Turn an OpenRouter-style slug ("anthropic/claude-fable-5.2") into its model part. */
const slugModel = (slug: string) => (slug.includes('/') ? slug.slice(slug.indexOf('/') + 1) : slug);

const board: Leaderboard = {
  benchmark: 'convex-coding-evals',
  url: SITE,
  feed: `${API} (runs:leaderboardScores, experiment=no_guidelines)`,
  terms: 'Convex publishes public coding evaluation results on convex.dev and open-sources the evaluation suite on GitHub.',
  costPer: 'run',
  aliases: {
    'ergo-1.0': 'amazon-ergo',
    'hy4-flash': 'tencent-hy4-flash',
    'deepseek-v4-pro': 'deepseek-v4-pro',
    'deepseek-v4-flash': 'deepseek-v4-flash',
    'deepseek-v4-flash-0731': 'deepseek-v4-flash-0731',
    'deepseek-v4.1-flash-1017': 'deepseek-v4-1-flash-1017',
  },
  stats: {
    latency: { name: 'Average run duration', unit: 'seconds', better: 'lower' },
  },
  parts: Object.fromEntries(Object.values(PARTS).map((p) => [p.key, { name: p.name, group: 'Category' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const res = await fetchJson<ConvexQueryResponse>(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        path: 'runs:leaderboardScores',
        args: { experiment: 'no_guidelines' },
        format: 'json',
      }),
    });
    if (res.status !== 'success' || !Array.isArray(res.value)) {
      throw new Error(`Unexpected Convex query response: ${res.status}`);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of res.value) {
      if (r.matchesSelectedBenchmark === false) continue;
      if (typeof r.totalScore !== 'number' || !Number.isFinite(r.totalScore)) continue;
      const metrics: Record<string, number> = {};
      if (typeof r.averageRunDurationMs === 'number' && Number.isFinite(r.averageRunDurationMs)) {
        metrics.latency = round2(r.averageRunDurationMs / 1000);
      }
      for (const [rawKey, val] of Object.entries(r.scores ?? {})) {
        const part = PARTS[rawKey];
        if (part && typeof val === 'number' && Number.isFinite(val)) {
          metrics[part.key] = round2(val * 100);
        }
      }
      const date = typeof r.latestRunTime === 'number' && Number.isFinite(r.latestRunTime)
        ? new Date(r.latestRunTime).toISOString().slice(0, 10)
        : undefined;
      const row: LeaderboardRow = {
        model: slugModel(r.model),
        setting: 'no guidelines',
        score: round2(r.totalScore * 100),
        date,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      };
      if (typeof r.averageRunCostUsd === 'number' && Number.isFinite(r.averageRunCostUsd) && r.averageRunCostUsd >= 0) {
        row.cost = round2(r.averageRunCostUsd);
      }
      if (typeof r.runCount === 'number' && r.runCount > 0) {
        row.trials = Math.round(r.runCount);
      }
      rows.push(row);
    }
    if (!rows.length) throw new Error('No Convex Coding Evals rows returned');
    return rows;
  },
};
export default board;
