import { openTtsCoverage, openTtsLanguages } from './open-tts-coverage.ts';
import type { Score } from './types.ts';

// All 15 scores, 135 secondary measurements, costs and run dates match this
// dashboard file at stored precision. Keep the raw rows for provenance only.
export function mockLeaderboard(benchmark: string): string | undefined {
  if (benchmark === 'vibecodingbench') return 'https://github.com/alt-research/vibe-coding-benchmark-public/blob/35befbd31ed9dcac6d07aa70ab0058551029a8c8/packages/dashboard/src/data/leaderboard.json';
}

// SamePinout marks runs void above 20% format failures. An unverified
// submission on another board may still be eligible for a rank.
export function voidHeadline(benchmark: string, verified?: boolean, metrics?: Score['metrics'] | null) {
  return !!mockLeaderboard(benchmark) || (benchmark === 'samepinout-v0' && verified !== true) ||
    openTtsCoverage(benchmark, metrics)?.complete === false;
}

// Matched and unlisted tuples have the same metrics and provenance columns.
export function voidStoredHeadline(row: readonly unknown[]) {
  const info = row[9] as Score['info'] | null;
  return voidHeadline(row[0] as string, info?.verified, row[8] as Score['metrics'] | null);
}

// Keep a mean over a subset out of both the headline field and the ranking picker.
export type PartOnly = Omit<Score, 'value'> & { value?: never; reportedMean?: number };
export function openBookPart(benchmark: string, key: string) {
  return benchmark === 'samepinout-v0' && (key === 'openJudgeAcc' || key === 'openFullCorrect');
}

// The two settings run independently. Only a valid open-book run contributes
// these measurements, even when the closed-book run had too many format failures.
export function openBookRun(s: Score | PartOnly): PartOnly | undefined {
  if (s.benchmark !== 'samepinout-v0' || !s.metrics) return;
  const metrics = Object.fromEntries(Object.entries(s.metrics).filter(([key, value]) =>
    openBookPart(s.benchmark, key) && Number.isFinite(value)));
  if (!Object.keys(metrics).length) return;
  const setting = s.setting?.replace(/^closed-book/, 'open-book').replace(/, void \(.*\)$/, '') ?? 'open-book';
  return { benchmark: s.benchmark, model: s.model, name: s.name, source: s.source, unit: s.unit, setting, metrics };
}

/** Keep a void headline out of every leaderboard. Retain independently valid parts for comparison. */
export function eligibleRuns(runs: Score[]) {
  const ranked: Score[] = [];
  const parts: PartOnly[] = [];
  for (const s of runs) {
    if (!voidHeadline(s.benchmark, s.info?.verified, s.metrics)) ranked.push(s);
    else if (openTtsLanguages(s.benchmark)) {
      const { value: reportedMean, ...observation } = s;
      parts.push({ ...observation, reportedMean });
    } else {
      const part = openBookRun(s);
      if (part) parts.push(part);
    }
  }
  return { ranked, parts };
}

/** Shared positions in an already sorted comparison, e.g. 1, 1, 3. Compare unrounded values. */
export function sharedRanks(values: number[]) {
  let rank = 0;
  return values.map((v, i) => i && values[i - 1] === v ? rank : (rank = i + 1));
}
