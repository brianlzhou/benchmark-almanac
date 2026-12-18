import type { LeaderboardRow } from '../leaderboards/types.ts';

/** Keep precision from fixed tables, including values that differ in the sixth
 * decimal place. Remove floating-point noise from scaling a fraction to percent.
 * Live feeds keep the established rounding for frequently changing estimates. */
export function scoreValues(row: LeaderboardRow, fixed: boolean, exactMetrics: readonly string[] = []) {
  const score = row.preserveSourceNumbers ? row.score : fixed || row.preserveScorePrecision
    ? Number(row.score.toPrecision(15))
    : Math.abs(row.score) < 10
      ? Math.round(row.score * 1e4) / 1e4
      : Math.round(row.score * 100) / 100;
  const metrics = Object.fromEntries(
    Object.entries(row.metrics ?? {})
      .filter(([, value]) => Number.isFinite(value))
      .map(([key, value]) => [key, row.preserveSourceNumbers ? value
        : Number(value.toPrecision(fixed || exactMetrics.includes(key) ? 15 : 5))]),
  );
  // A cost quoted directly in USD can carry more than 15 significant digits.
  // Only opt in for unscaled costs. Other readers convert prices or publish estimates.
  const cost = typeof row.cost !== 'number' || !Number.isFinite(row.cost) || row.cost <= 0 ? null
    : row.preserveCostPrecision && row.preserveSourceNumbers ? row.cost
    : Number(row.cost.toPrecision(fixed || row.preserveCostPrecision ? 15 : 4));
  return { score, metrics, cost };
}

/** The interval and the score used to check its bounds must share a precision. */
export function intervalValue(value: unknown, fixed: boolean, preserveSourceNumbers?: boolean): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return preserveSourceNumbers ? value : Number(value.toPrecision(fixed ? 15 : 5));
}
