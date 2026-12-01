// Microsoft Foundry model benchmarks feed (ai.azure.com). Publishes per-model accuracy, run cost,
// and token counts across Inspect AI and safety datasets.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';

export const FOUNDRY_URL = 'https://ai.azure.com/explore/models/benchmarks';
export const FOUNDRY_FEED = 'https://ai.azure.com/modelcache/benchmarks/en/prod/indexEntitiesResponse/benchmarks.json';
export const FOUNDRY_TERMS = 'Microsoft Foundry publishes this public benchmark catalog feed. The almanac credits and links Microsoft Foundry.';

export const FOUNDRY_STATS: NonNullable<Leaderboard['stats']> = {
  inputTokens: { name: 'Total input tokens', unit: 'tokens', better: 'lower' },
  outputTokens: { name: 'Total output tokens', unit: 'tokens', better: 'lower' },
  reasoningTokens: { name: 'Total reasoning tokens', unit: 'tokens', better: 'lower' },
  cachedReadTokens: { name: 'Cached input read tokens', unit: 'tokens' },
  cachedWriteTokens: { name: 'Cached input write tokens', unit: 'tokens' },
};

export interface FoundryMetrics {
  accuracy?: number | null;
  benchmark_run_cost_usd?: number | null;
  total_input_tokens?: number | null;
  total_output_tokens?: number | null;
  total_reasoning_tokens?: number | null;
  total_cached_input_read_tokens?: number | null;
  total_cached_input_write_tokens?: number | null;
}

export interface FoundryEntry {
  annotations?: {
    tags?: { azure_model_name?: string; azure_registry_name?: string };
    assetSpec?: {
      datasetFamily?: string;
      datasetName?: string;
      modelName?: string;
      metrics?: FoundryMetrics;
    };
  };
  properties?: { properties?: { n_shot?: string } };
}

export function cleanFoundryModel(raw: string): string {
  // Strip Fireworks/provider routing prefix ("FW-Kimi-K3" -> "Kimi-K3") when present
  return raw.replace(/^FW-/, '').trim();
}

export async function fetchFoundryEntries(datasetFamily: string): Promise<FoundryEntry[]> {
  const payload = await fetchJson<{ value?: FoundryEntry[] }>(FOUNDRY_FEED);
  if (!Array.isArray(payload.value)) throw new Error('Microsoft Foundry feed missing value array');
  return payload.value.filter((e) => e.annotations?.assetSpec?.datasetFamily === datasetFamily);
}

export function foundryRowFromMetrics(
  model: string,
  score: number,
  m: FoundryMetrics,
  extraMetrics?: Record<string, number>,
  setting?: string,
): LeaderboardRow {
  const metrics: Record<string, number> = { ...(extraMetrics ?? {}) };
  if (typeof m.total_input_tokens === 'number' && m.total_input_tokens > 0) metrics.inputTokens = m.total_input_tokens;
  if (typeof m.total_output_tokens === 'number' && m.total_output_tokens > 0) metrics.outputTokens = m.total_output_tokens;
  if (typeof m.total_reasoning_tokens === 'number' && m.total_reasoning_tokens > 0) metrics.reasoningTokens = m.total_reasoning_tokens;
  if (typeof m.total_cached_input_read_tokens === 'number' && m.total_cached_input_read_tokens > 0) metrics.cachedReadTokens = m.total_cached_input_read_tokens;
  if (typeof m.total_cached_input_write_tokens === 'number' && m.total_cached_input_write_tokens > 0) metrics.cachedWriteTokens = m.total_cached_input_write_tokens;
  const cost = typeof m.benchmark_run_cost_usd === 'number' && Number.isFinite(m.benchmark_run_cost_usd) && m.benchmark_run_cost_usd >= 0
    ? m.benchmark_run_cost_usd
    : undefined;
  return {
    model: cleanFoundryModel(model),
    score,
    ...(setting ? { setting } : {}),
    ...(cost !== undefined ? { cost } : {}),
    ...(Object.keys(metrics).length ? { metrics } : {}),
  };
}
