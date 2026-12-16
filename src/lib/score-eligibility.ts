import type { Score } from './types.ts';

// SamePinout marks runs void above 20% format failures. An unverified
// submission on another board may still be eligible for a rank.
export function voidHeadline(benchmark: string, verified?: boolean) {
  return benchmark === 'samepinout-v0' && verified !== true;
}

export type PartOnly = Omit<Score, 'value'> & { value?: never };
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
    if (!voidHeadline(s.benchmark, s.info?.verified)) ranked.push(s);
    else {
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
