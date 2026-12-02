// Shared reader for Prime Intellect Environments Hub evaluations.
// Prime Intellect's list query (getEvaluations) began filtering to show_on_leaderboard=true on 2026-11-26,
// hiding older public runs that remain publicly accessible by id via getEvaluationById (and per-sample
// metrics via getEvaluationResultsPaginated). The two queries were named getEvaluationsFromMongoDB and
// getEvaluationByIdFromMongoDB until December 2026. This helper merges both so new leaderboard runs are picked up live
// while existing public runs keep their full scores and metrics.
import { fetchJson } from '../util.ts';

const API = 'https://app.primeintellect.ai/api/trpc/environments.';
const META_SAMPLE_KEYS = new Set(['id', 'example_id', 'rollout_number', 'prompt', 'completion', 'answer', 'reward', 'numSteps', 'totalTime', 'info', 'trace_id']);

export const primeListFeed = (environmentId: string, skip = 0) =>
  API + 'getEvaluations?input=' + encodeURIComponent(JSON.stringify({ json: { environmentId, skip, limit: 100 } }));

export const primeByIdFeed = (environmentId: string, evaluationId: string) =>
  API + 'getEvaluationById?input=' + encodeURIComponent(JSON.stringify({ json: { environmentId, evaluationId } }));

export const primeResultsFeed = (environmentId: string, evaluationId: string, page = 1, limit = 100) =>
  API + 'getEvaluationResultsPaginated?input=' + encodeURIComponent(JSON.stringify({ json: { environmentId, evaluationId, page, limit, grouped: false } }));

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface PrimeBaseEvaluation {
  _id: string;
}

type PrimeWithMetrics = PrimeBaseEvaluation & {
  status?: string;
  detailedMetrics?: { metricsStats?: Record<string, { mean?: number }> };
  metadata?: { avg_metrics?: Record<string, number> };
};

/** Compute mean per-sample metric columns when getEvaluationById omits detailedMetrics/avg_metrics. */
async function sampleMetricMeans(environmentId: string, evaluationId: string): Promise<Record<string, number>> {
  const sums = new Map<string, number>();
  const counts = new Map<string, number>();
  for (let page = 1; ; page++) {
    // Read raw per-sample rollout rows directly so rollout-level debug fields don't trigger board-level field watch.
    const res = await fetch(primeResultsFeed(environmentId, evaluationId, page, 100), { headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`${res.status} ${primeResultsFeed(environmentId, evaluationId, page, 100)}`);
    const payload = (await res.json()) as {
      result: { data: { json: { results: Record<string, unknown>[]; pagination?: { hasMore?: boolean; totalPages?: number; page?: number } } } };
    };
    const { results = [], pagination } = payload.result.data.json;
    for (const row of results) {
      for (const [k, v] of Object.entries(row)) {
        if (META_SAMPLE_KEYS.has(k) || typeof v !== 'number' || !Number.isFinite(v)) continue;
        sums.set(k, (sums.get(k) ?? 0) + v);
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
    }
    const hasMore = pagination?.hasMore ?? (pagination?.totalPages !== undefined && page < pagination.totalPages);
    if (!hasMore || !results.length) break;
    await wait(200);
  }
  const out: Record<string, number> = {};
  for (const [k, sum] of sums) out[k] = sum / counts.get(k)!;
  return out;
}

/**
 * Fetches all public evaluations from the list endpoint, plus any known public evaluation IDs hidden by
 * show_on_leaderboard=false. When fillMetrics is true, fills missing detailedMetrics.metricsStats / metadata.avg_metrics
 * from paginated per-sample results.
 */
export async function fetchPrimeEvaluations<T extends PrimeBaseEvaluation>(
  environmentId: string,
  knownIds: readonly string[] = [],
  options: { fillMetrics?: boolean; metricTarget?: 'detailed' | 'avg_metrics' } = {},
): Promise<T[]> {
  const byId = new Map<string, T>();
  let skip = 0;
  for (;;) {
    const payload = await fetchJson<{
      result: { data: { json: { evaluations: T[]; pagination: { total: number; hasMore: boolean } } } };
    }>(primeListFeed(environmentId, skip));
    const { evaluations, pagination } = payload.result.data.json;
    for (const e of evaluations) if (e._id) byId.set(e._id, e);
    skip += evaluations.length;
    if (!pagination.hasMore) {
      if (skip !== pagination.total) throw new Error('Incomplete Prime Intellect pagination');
      break;
    }
    if (!evaluations.length) throw new Error('Empty Prime Intellect results page');
    await wait(1050);
  }

  for (const eid of knownIds) {
    if (byId.has(eid)) continue;
    const payload = await fetchJson<{ result: { data: { json: T | null } } }>(primeByIdFeed(environmentId, eid));
    const entry = payload.result.data.json;
    if (!entry || entry._id !== eid) throw new Error(`Missing Prime Intellect evaluation ${eid}`);
    byId.set(eid, entry);
    await wait(150);
  }

  if (options.fillMetrics) {
    for (const entry of byId.values()) {
      const m = entry as unknown as PrimeWithMetrics;
      if (m.status && m.status !== 'COMPLETED') continue;
      const hasDetailed = Object.keys(m.detailedMetrics?.metricsStats ?? {}).length > 0;
      const hasAvg = Object.keys(m.metadata?.avg_metrics ?? {}).length > 0;
      if (options.metricTarget === 'avg_metrics') {
        if (!hasAvg) {
          const means = hasDetailed
            ? Object.fromEntries(
                Object.entries(m.detailedMetrics!.metricsStats!)
                  .filter(([, v]) => typeof v.mean === 'number' && Number.isFinite(v.mean))
                  .map(([k, v]) => [k, v.mean!]),
              )
            : await sampleMetricMeans(environmentId, entry._id);
          if (Object.keys(means).length) m.metadata = { ...(m.metadata ?? {}), avg_metrics: means };
        }
      } else if (!hasDetailed) {
        // Compute from per-sample rollout columns so detailedMetrics.metricsStats matches the original metric set
        // (metadata.avg_metrics can include extra operational fields like num_turns or malformed_submission_count).
        const means = await sampleMetricMeans(environmentId, entry._id);
        if (Object.keys(means).length) {
          m.detailedMetrics = {
            ...(m.detailedMetrics ?? {}),
            metricsStats: Object.fromEntries(Object.entries(means).map(([k, mean]) => [k, { mean }])),
          };
        }
      }
    }
  }

  return [...byId.values()];
}
