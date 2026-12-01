// Zerolang Editing (Prime Intellect environment): agents repair and refactor Zerolang programs via graph editing tools.
// Reads the dashboard's public MongoDB evaluation list for the environment.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const ENV_ID = 'soy0a3et0kgsfyl2floaetn5';
const PAGE = 'https://app.primeintellect.ai/dashboard/environments/pandelis/zerolang-editing/evals';
const FEED = `https://app.primeintellect.ai/api/trpc/environments.getEvaluationsFromMongoDB?input=${encodeURIComponent(JSON.stringify({ json: { environmentId: ENV_ID, skip: 0, limit: 100 } }))}`;

interface EvalEntry {
  _id: string;
  model_name?: string;
  framework?: string;
  created_at?: string;
  createdAt?: string;
  semanticVersion?: string;
  statistics?: { avgReward?: number | null };
  detailedMetrics?: { metricsStats?: Record<string, { mean?: number }> };
  metadata?: { model?: string; num_examples?: number; rollouts_per_example?: number; date?: string; time_ms?: number; time?: number; sampling_args?: { reasoning_effort?: string } };
  team?: { name?: string; slug?: string };
  user?: { name?: string; slug?: string };
}

const board: Leaderboard = {
  benchmark: 'zerolang-editing',
  url: PAGE,
  feed: FEED,
  terms: 'Prime Intellect allows environment pages and disallows /api in robots.txt. Public evaluation results are imported with credit and link.',
  async fetch(): Promise<LeaderboardRow[]> {
    const payload = await fetchJson<{ result: { data: { json: { evaluations: EvalEntry[] } } } }>(FEED);
    const evals = payload.result?.data?.json?.evaluations ?? [];
    const rows: LeaderboardRow[] = [];
    for (const e of evals) {
      const score = e.statistics?.avgReward;
      const model = e.metadata?.model || e.model_name;
      if (!model || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const m = e.metadata;
      const setting = [e.semanticVersion, m?.num_examples ? `${m.num_examples} examples` : '', m?.sampling_args?.reasoning_effort].filter(Boolean).join(', ') || undefined;
      const metrics: Record<string, number> = {};
      for (const [k, s] of Object.entries(e.detailedMetrics?.metricsStats ?? {})) {
        if (typeof s.mean === 'number' && Number.isFinite(s.mean)) metrics[k] = s.mean;
      }
      rows.push({
        model,
        score,
        harness: e.framework || undefined,
        setting,
        trials: m?.rollouts_per_example,
        date: (m?.date || e.created_at || e.createdAt)?.slice(0, 10),
        submitter: e.team?.name || e.team?.slug || e.user?.name || e.user?.slug,
        link: `${PAGE}/${e._id}`,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('Zerolang Editing: no public evaluations');
    return rows;
  },
};

export default board;
