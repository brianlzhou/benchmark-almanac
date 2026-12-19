import { BIO_ALIASES, BIO_FEED, BIO_STATS, BIO_TERMS, bioFeed, bioUsage, type BioUsage } from '../../leaderboards/biosecbench-refusal.ts';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';

interface Scope {
  benchmark: string;
  key: string;
  url: string;
  evaluations: number;
  minimum: number;
  metric: 'percent' | 'Brier skill';
}
interface Result extends BioUsage {
  id: string;
  rank: number;
  model: string;
  modelVariant: string | null;
  harness: string;
  score?: number;
  scorePct?: number;
}
interface Release {
  schemaVersion: number;
  resultVersion: string;
  benchmarks: {
    id: string;
    canonicalUrl: string;
    v2EvaluationCount: number;
    scoreScale?: { label: string; min: number; max: number };
  }[];
  benchmarkLeaderboards: Record<string, Result[]>;
}

// Read the publisher's per-benchmark aggregates. Some V1 boards have no
// weight in the combined ranking, and Brier skill is a signed score.
export function latchBioV1(scope: Scope): Leaderboard {
  const { benchmark, key, url, evaluations, minimum, metric } = scope;
  const skill = metric === 'Brier skill';
  return {
    benchmark, url, feed: bioFeed(key), terms: BIO_TERMS, aliases: BIO_ALIASES,
    harnesses: 'system',
    reference: ['Pi'],
    stats: { ...BIO_STATS, rank: { name: 'Published rank', unit: 'count', better: 'lower' } },
    async fetch(): Promise<LeaderboardRow[]> {
      const data = await fetchJson<Release>(BIO_FEED);
      const matches = data.benchmarks?.filter(b => b.id === key);
      if (data.schemaVersion !== 1 || data.resultVersion !== 'v1' || matches?.length !== 1 ||
          matches[0].canonicalUrl !== url || matches[0].v2EvaluationCount !== evaluations) {
        throw new Error('Review LatchBio release or evaluation count for ' + benchmark);
      }
      const scale = matches[0].scoreScale;
      if (skill ? scale?.label !== metric || scale.min !== -3 || scale.max !== 1 : scale != null) {
        throw new Error('Review LatchBio score scale for ' + benchmark);
      }
      const rows = data.benchmarkLeaderboards?.[key];
      if (!Array.isArray(rows) || rows.length < minimum) throw new Error('Missing ranked results for ' + benchmark);
      const ids = new Set<string>(), seen = new Set<string>(), reference = new Set<string>();
      const results = rows.map((r, index): LeaderboardRow => {
        const model = r.model?.trim().replace(/\*$/, '').trim();
        const setting = r.modelVariant ?? undefined;
        const harness = r.harness?.trim();
        const identity = JSON.stringify([model, setting, harness]);
        if (!model || !harness || !r.id?.trim() || ids.has(r.id) || seen.has(identity) || r.rank !== index + 1 ||
            (setting !== undefined && setting !== 'LSVP') || r.model.trim().endsWith('*') !== (setting === 'LSVP')) {
          throw new Error('Check LatchBio configuration or rank for ' + benchmark);
        }
        ids.add(r.id);
        seen.add(identity);
        if (harness === 'Pi') reference.add(model);
        const score = skill ? r.score : r.scorePct;
        if (typeof score !== 'number' || !Number.isFinite(score) || (skill ? 'scorePct' in r : 'score' in r) ||
            score < (skill ? -3 : 0) || score > (skill ? 1 : 100)) {
          throw new Error('Invalid LatchBio ' + metric + ' score for ' + benchmark);
        }
        if (typeof r.avgCost !== 'number' || !Number.isFinite(r.avgCost) || r.avgCost <= 0 ||
            typeof r.avgTokens !== 'number' || !Number.isFinite(r.avgTokens) || r.avgTokens <= 0 ||
            (r.avgTurns !== null && (typeof r.avgTurns !== 'number' || !Number.isFinite(r.avgTurns) || r.avgTurns < 0))) {
          throw new Error('Review LatchBio usage fields for ' + benchmark);
        }
        return {
          model, harness, setting, score, ...bioUsage(r, { rank: r.rank }),
          preserveSourceNumbers: true, preserveCostPrecision: true,
        };
      });
      if (results.some((r, i) => !reference.has(r.model) || (i > 0 && r.score > results[i - 1].score))) {
        throw new Error('Review LatchBio reference harness or ordering for ' + benchmark);
      }
      return results;
    },
  };
}
