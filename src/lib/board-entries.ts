// Pure helpers for deduplicating and labeling official leaderboard entries, shared by src/lib/data.ts,
// src/components/ModelName.astro, and Node unit tests (no JSON or Vite imports).
import { hkey, isDedicatedHarnessBenchmark } from './entry-kind.ts';
import type { Benchmark, Score } from './types.ts';

/** Minimum pooled model count at which a named unlisted entry keeps its summary name (e.g. "Five-model average"). */
export const NAMED_AGGREGATE_MIN_MODELS = 4;

/** True when an unlisted entry represents a named multi-model aggregate run under a single harness or system. */
export function isNamedAggregate(s: {
  model?: string | null;
  name?: string | null;
  system?: string | null;
  models?: readonly string[] | null;
}): boolean {
  const sys = s.system && s.system !== 'Several models' ? s.system.trim() : undefined;
  return !s.model && Boolean(s.name?.trim()) && Boolean(sys) && (s.models?.length ?? 0) >= NAMED_AGGREGATE_MIN_MODELS;
}

/**
 * Harness label to attach as `system` on a dedicated harness benchmark. A system board can also
 * opt in for unlisted entries whose names only describe the models, including blends.
 * Returns undefined when the row has no usable harness or when the harness repeats one of `ownNames`.
 */
export function dedicatedHarnessSystem(
  benchmark: Pick<Benchmark, 'id' | 'harnessScope'> | undefined,
  harness: string | null | undefined,
  ownNames: readonly (string | null | undefined)[],
  showUnlistedHarness = false,
): string | undefined {
  if (!showUnlistedHarness && !isDedicatedHarnessBenchmark(benchmark)) return undefined;
  const h = harness?.trim();
  if (!h || h.toLowerCase() === 'unknown') return undefined;
  const hk = hkey(h);
  if (!hk) return undefined;
  if (ownNames.some((n) => n && hkey(n) === hk)) return undefined;
  return h;
}

/**
 * Deduplication key for `bestPerModel`. On regular boards, only explicit `system` rows keep their harness and
 * blend model list in the key. On dedicated harness boards (unless `byModel` is set for the per-model `Models`
 * and `Standard harness` tabs), distinct harnesses stay apart for tracked models and unlisted aggregates alike.
 */
export function entryDedupKey(
  s: Pick<Score, 'model' | 'name' | 'system' | 'harness' | 'info'>,
  benchmark: Pick<Benchmark, 'id' | 'harnessScope'>,
  opts?: { byModel?: boolean },
): string {
  const base = s.model || `~${s.name}`;
  if (opts?.byModel) return base;
  const hRaw = isDedicatedHarnessBenchmark(benchmark) ? (s.system ?? s.harness?.trim() ?? '') : (s.system ?? '');
  const h = hRaw.toLowerCase() === 'unknown' ? '' : hRaw;
  if (!h) return base;
  return `${base}|${h}|${(s.info?.models ?? []).join('+')}`;
}

/** A board can put a participant's effort in the team's name. Joining the
 * participant names for display would otherwise hide that setting. */
export function blendEffort(name: string | undefined, members: readonly string[] | undefined) {
  if (!members || members.length < 2) return;
  const suffix = name?.match(/\(([\w.-]+): (minimal|low|medium|high|xhigh|max)\)$/i);
  if (!suffix) return;
  const who = suffix[1].toLowerCase();
  const matches = members.map(m => m.toLowerCase().split(/[^a-z0-9.-]+/).includes(who));
  const index = matches.indexOf(true);
  if (index !== -1 && index === matches.lastIndexOf(true)) return { index, effort: suffix[2] };
}

/** Format a leaderboard entry label ("Arca + GPT-6 Astra", "ZCode (Five-model average)", or the model). */
export function formatEntryLabel(
  s: Pick<Score, 'model' | 'name' | 'system' | 'info'>,
  nameOf: (id: string) => string,
): string {
  const own = s.model ? nameOf(s.model) : (s.name ?? '');
  const sys = s.system && s.system !== 'Several models' ? s.system : undefined;
  if (s.info?.models && s.info.models.length > 1) {
    if (isNamedAggregate({ model: s.model, name: s.name, system: sys, models: s.info.models })) {
      return `${sys} (${s.name!.trim()})`;
    }
    const blend = s.info.models.map(nameOf).join(' + ');
    return sys ? `${sys} (${blend})` : blend;
  }
  return sys ? `${sys} + ${own}` : own;
}

/** Runs for a disclosure when a best-per-entry ranking would hide distinct settings.
 * The caller has already selected the entry view. The effort table covers tracked models only.
 * A chart table covers a run only when one axis actually shows the headline score. */
export function settingRuns(
  runs: Score[],
  benchmark: Pick<Benchmark, 'id' | 'harnessScope' | 'better' | 'unit'>,
  options: { byModel: boolean; effort: boolean; chartScores: Score[] },
): Score[] {
  const rows = runs.filter(r => r.source === 'leaderboard' && r.benchmark === benchmark.id &&
    r.unit === (benchmark.unit ?? '%') && !r.measure && Number.isFinite(r.value) && (!options.effort || !r.model));
  if (rows.length < 2) return [];
  const covered = new Set(options.chartScores);
  const entries = Map.groupBy(rows, r => entryDedupKey(r, benchmark, options));
  const clean = (s?: string | null) => s && s !== 'unknown' ? s.trim() : '';
  const hidden = [...entries.values()].filter(group => group.length > 1 && group.some(r => !covered.has(r)) &&
    new Set(group.map(r => JSON.stringify([clean(r.setting), clean(r.harness)]))).size > 1);
  if (!hidden.length) return [];
  // Keep small comparisons together. On longer boards, singleton scores are already in the ranking.
  const selected = rows.length <= 10 && !options.effort && !covered.size ? rows : hidden.flat();
  const sign = benchmark.better === 'lower' ? -1 : 1;
  return selected.sort((a, b) => sign * (b.value - a.value));
}

/** Board costs are USD per task unless the board supplies a full-run denominator. */
export function boardCostLabel(benchmark: string, per?: 'task' | 'run'): string {
  if (per === 'run') return 'Cost per run';
  return benchmark === 'customer-support-tickets-anthropic' ? 'Cost per ticket' : 'Cost per task';
}
