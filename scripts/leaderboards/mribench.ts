// The task set is private. LatchBio publishes a separate MRIBench V1 aggregate file.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { BIO_ALIASES, BIO_STATS, BIO_TERMS, bioUsage, type BioUsage } from './biosecbench-refusal.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://benchmarks.bio/mribench';
const FEED = 'https://benchmarks.bio/benchmarks/mribench/latest.json';

interface Release {
  schemaVersion: number;
  resultVersion: string;
  canonicalUrl: string;
  scoreDefinition: string;
  benchmark: {
    id: string; label: string; evalCount: number; v1Only: boolean;
    scoreScope: { label: string; evaluationCount: number };
  };
  results: (BioUsage & {
    id: string; rank: number; model: string; modelVariant: string | null; harness: string; scorePct: number;
  })[];
}

export function mriBench(data: Release): LeaderboardRow[] {
  const b = data.benchmark;
  if (data.schemaVersion !== 1 || data.resultVersion !== 'v1' || data.canonicalUrl !== PAGE ||
      !data.scoreDefinition?.includes('0–100 percentage scale using Current V1 evaluation set (50 evaluations)') ||
      b?.id !== 'mribench' || b.label !== 'MRIBench' || b.v1Only !== true || b.evalCount !== 50 ||
      b.scoreScope?.label !== 'Current V1 evaluation set' || b.scoreScope.evaluationCount !== 50 ||
      !Array.isArray(data.results) || data.results.length < 30) throw new Error('MRIBench edition or coverage changed');
  const ids = new Set<string>(), seen = new Set<string>(), reference = new Set<string>();
  const rows = data.results.map((r, i): LeaderboardRow => {
    const model = r.model?.trim().replace(/\*$/, '').trim();
    const setting = r.modelVariant ?? undefined;
    const harness = r.harness?.trim();
    const key = JSON.stringify([model, setting, harness]);
    if (!model || !harness || !r.id?.trim() || ids.has(r.id) || seen.has(key) || r.rank !== i + 1 ||
        (r.modelVariant !== null && setting !== 'LSVP') || r.model.endsWith('*') !== (setting === 'LSVP'))
      throw new Error('MRIBench configuration or rank changed');
    if (!Number.isFinite(r.scorePct) || r.scorePct < 0 || r.scorePct > 100 || 'score' in r ||
        (i > 0 && data.results[i - 1].scorePct < r.scorePct)) throw new Error('MRIBench score or order changed');
    if (typeof r.avgCost !== 'number' || !Number.isFinite(r.avgCost) || r.avgCost <= 0 ||
        typeof r.avgTokens !== 'number' || !Number.isSafeInteger(r.avgTokens) || r.avgTokens <= 0 ||
        typeof r.avgTurns !== 'number' || !Number.isFinite(r.avgTurns) || r.avgTurns < 0)
      throw new Error('MRIBench usage fields changed');
    ids.add(r.id);
    seen.add(key);
    if (harness === 'Pi') reference.add(JSON.stringify([model, setting]));
    return { model, setting, harness, score: r.scorePct, ...bioUsage(r, { rank: r.rank }),
      preserveSourceNumbers: true, preserveCostPrecision: true };
  });
  if (reference.size < 22 || rows.some(r => !reference.has(JSON.stringify([r.model, r.setting]))))
    throw new Error('MRIBench reference configuration missing');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'mribench', url: PAGE, feed: FEED, terms: BIO_TERMS, aliases: BIO_ALIASES,
  harnesses: 'system', reference: ['Pi'],
  stats: { ...BIO_STATS, rank: { name: 'Published rank', unit: 'count', better: 'lower' } },
  async fetch() { return mriBench(await fetchJson<Release>(FEED)); },
};
export default board;
