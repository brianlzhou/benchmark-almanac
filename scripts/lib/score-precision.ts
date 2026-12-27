import type { LeaderboardRow } from '../leaderboards/types.ts';

export function validCalendarDay(date: unknown): date is string {
  return typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date;
}

// A price date describes the two token rates. Keep it out of the numeric
// metrics, which can be ranked, and out of the observation date.
export function validPriceDate(date: unknown, metrics: unknown): date is string {
  if (!metrics || typeof metrics !== 'object') return false;
  const { priceIn, priceOut } = metrics as Record<string, unknown>;
  return [priceIn, priceOut].every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0) &&
    validCalendarDay(date);
}

// The publisher labels input and output rates per million but gives no billing
// unit for cached_input. Preserve only the original numeric observation.
export function validCachedInputRaw(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 &&
    Number(value.toPrecision(15)) === value;
}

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
