// The URL uses metagenomics-diet, but LatchBio keys its Diet results by
// metagenomicsbench-diet. The separate 100-evaluation board uses metagenomics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { BIO_ALIASES, BIO_FEED, BIO_STATS, BIO_TERMS, bioFeed, bioUsage, type BioResult } from './biosecbench-refusal.ts';
import { fetchJson } from '../lib/util.ts';

const id = 'metagenomicsbench-diet';
const project = 'https://benchmarks.bio/metagenomics-diet';
type DietFeed = {
  resultVersion: string;
  benchmarks: { id: string; label: string; canonicalUrl: string; v2EvaluationCount: number; excludeFromOverall: boolean }[];
  benchmarkLeaderboards: Record<string, (BioResult & { rank: number })[]>;
};

export function dietRows(input: unknown): LeaderboardRow[] {
  const source = input as DietFeed;
  const meta = source?.benchmarks?.filter(b => b.id === id);
  const rows = source?.benchmarkLeaderboards?.[id];
  if (source?.resultVersion !== 'v1' || meta?.length !== 1 || meta[0].label !== 'MetagenomicsBench-Diet' ||
      meta[0].canonicalUrl !== project || meta[0].v2EvaluationCount !== 44 || meta[0].excludeFromOverall !== true ||
      !Array.isArray(rows) || rows.length < 37) throw new Error('Review MetagenomicsBench-Diet scope');
  const seen = new Set<string>();
  const models = new Set<string>();
  const entries = rows.map<LeaderboardRow>((r, i) => {
    const model = r.model?.replace(/\*$/, '').trim();
    const key = JSON.stringify([model, r.harness, r.modelVariant || null]);
    // The three runs of 44 evaluations give 132 outcomes. Check the published
    // percentage at its displayed precision, without recomputing the headline.
    const pct = r.scorePct;
    if (!model || model.includes('*') || !r.harness?.trim() || seen.has(key) ||
        (r.model.endsWith('*') !== (r.modelVariant === 'LSVP')) ||
        (r.modelVariant != null && r.modelVariant !== 'LSVP') ||
        r.rank !== i + 1 || !Number.isFinite(pct) || pct < 0 || pct > 100 ||
        (i && pct > rows[i - 1].scorePct) || Math.abs(pct - Math.round(pct * 132 / 100) * 100 / 132) > 0.005001 ||
        ![r.avgTurns, r.avgTokens, r.avgCost].every(v => typeof v === 'number' && Number.isFinite(v) && v > 0))
      throw new Error('Review MetagenomicsBench-Diet row ' + (i + 1));
    seen.add(key);
    models.add(model);
    return { model, harness: r.harness, setting: r.modelVariant || undefined, score: pct, trials: 3,
      preserveCostPrecision: true, ...bioUsage(r, { rank: r.rank }) };
  });
  if (models.size < 25) throw new Error('Review MetagenomicsBench-Diet model coverage');
  return entries;
}

const board: Leaderboard = {
  benchmark: id, url: project, feed: bioFeed(id), terms: BIO_TERMS,
  harnesses: 'system', reference: ['Pi'], aliases: BIO_ALIASES,
  headline: 'LatchBio reports the pass rate across 44 evaluations with three runs each. The Diet board does not contribute to the V1 overall score.',
  stats: { ...BIO_STATS, rank: { name: 'Published rank', unit: 'count', better: 'lower' } },
  exactMetrics: ['totalTokens', 'turns'],
  fetch: async () => dietRows(await fetchJson(BIO_FEED)),
};
export default board;
