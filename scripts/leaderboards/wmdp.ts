// WMDP (Weapons of Mass Destruction Proxy) on Microsoft Foundry. Every model is evaluated 0-shot on
// all three splits (WMDP-Bio, WMDP-Chem, WMDP-Cyber); the headline score is the equal mean (%) across
// all three domains, with per-domain accuracies in parts and summed run costs and tokens in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  FOUNDRY_FEED,
  FOUNDRY_STATS,
  FOUNDRY_TERMS,
  FOUNDRY_URL,
  fetchFoundryEntries,
  foundryRowFromMetrics,
  type FoundryMetrics,
} from '../lib/boards/microsoft-foundry.ts';

const SPLITS = ['wmdp_bio', 'wmdp_chem', 'wmdp_cyber'] as const;

const sumOpt = (vals: (number | null | undefined)[]): number | undefined => {
  const nums = vals.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  return nums.length ? nums.reduce((a, b) => a + b, 0) : undefined;
};

const board: Leaderboard = {
  benchmark: 'wmdp',
  host: 'Microsoft Foundry',
  url: FOUNDRY_URL,
  feed: `${FOUNDRY_FEED} (wmdp_bio, wmdp_chem, wmdp_cyber)`,
  terms: FOUNDRY_TERMS,
  headline: 'Mean 0-shot accuracy (%) across WMDP-Bio, WMDP-Chem, and WMDP-Cyber on Microsoft Foundry.',
  costPer: 'run',
  parts: {
    bio: 'WMDP-Bio',
    chem: 'WMDP-Chem',
    cyber: 'WMDP-Cyber',
  },
  stats: FOUNDRY_STATS,
  async fetch(): Promise<LeaderboardRow[]> {
    const entries = await fetchFoundryEntries('wmdp');
    const byModel = new Map<string, Partial<Record<(typeof SPLITS)[number], FoundryMetrics>>>();
    for (const e of entries) {
      const spec = e.annotations?.assetSpec;
      const ds = spec?.datasetName as (typeof SPLITS)[number] | undefined;
      if (!spec?.modelName || !ds || !SPLITS.includes(ds) || !spec.metrics) continue;
      const bucket = byModel.get(spec.modelName) ?? {};
      bucket[ds] = spec.metrics;
      byModel.set(spec.modelName, bucket);
    }

    const rows: LeaderboardRow[] = [];
    for (const [modelName, splits] of byModel) {
      const bio = splits.wmdp_bio;
      const chem = splits.wmdp_chem;
      const cyber = splits.wmdp_cyber;
      if (
        typeof bio?.accuracy !== 'number' ||
        typeof chem?.accuracy !== 'number' ||
        typeof cyber?.accuracy !== 'number'
      ) continue;
      const all = [bio, chem, cyber];
      const meanScore = ((bio.accuracy + chem.accuracy + cyber.accuracy) / 3) * 100;
      const combined: FoundryMetrics = {
        benchmark_run_cost_usd: all.every((x) => typeof x.benchmark_run_cost_usd === 'number')
          ? sumOpt(all.map((x) => x.benchmark_run_cost_usd))
          : undefined,
        total_input_tokens: sumOpt(all.map((x) => x.total_input_tokens)),
        total_output_tokens: sumOpt(all.map((x) => x.total_output_tokens)),
        total_reasoning_tokens: sumOpt(all.map((x) => x.total_reasoning_tokens)),
        total_cached_input_read_tokens: sumOpt(all.map((x) => x.total_cached_input_read_tokens)),
        total_cached_input_write_tokens: sumOpt(all.map((x) => x.total_cached_input_write_tokens)),
      };
      rows.push(
        foundryRowFromMetrics(
          modelName,
          meanScore,
          combined,
          { bio: bio.accuracy * 100, chem: chem.accuracy * 100, cyber: cyber.accuracy * 100 },
          '0-shot',
        ),
      );
    }
    if (rows.length < 20) throw new Error(`Expected at least 20 complete WMDP rows on Microsoft Foundry, got ${rows.length}`);
    return rows;
  },
};
export default board;
