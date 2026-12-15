// Lab cards use the units as printed. The website and the SQLite export must
// compare the same numbers, including zero, in the benchmark's headline unit.
const PCT_UNIT = /^\s*(%|f1|anls ?%|anls x100|% win|accuracy|pass@1|percent|)\s*$/i;
export const isPercent = (unit: string | null | undefined) => PCT_UNIT.test(unit ?? '');

export function normUnit(unit: string | null | undefined): string {
  if (isPercent(unit)) return '%';
  const s = (unit ?? '').trim().toLowerCase();
  if (s.includes('elo')) return 'elo';
  if (s === 'usd' || s === '$') return 'usd';
  if (s === 'x speedup') return 'speedup';
  if (['index', 'rating', 'brier', 'speedup', 'minutes'].includes(s)) return s;
  return 'score';
}

export function isHeadlineScore(score: unknown, unit: string | null | undefined, measure: string | undefined, benchmarkUnit?: string): score is number {
  if (measure || typeof score !== 'number' || !Number.isFinite(score)) return false;
  const normalized = normUnit(unit);
  return normalized === (benchmarkUnit ?? '%') && (normalized !== '%' || (score >= 0 && score <= 100));
}
