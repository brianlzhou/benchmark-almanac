import type { LeaderboardRow } from '../../leaderboards/types.ts';

export type PaperComponents = Omit<LeaderboardRow, 'score' | 'metrics'> & { metrics: Record<string, number> };
type Formula =
  | { kind: 'mean'; keys: string[] }
  | { kind: 'rate'; keys: string[]; denominator: number }
  | { kind: 'weightedGeometricMean'; keys: string[]; weights: number[] };

/** Combine only the named measures from the same complete evaluation.
 * The caller pins the source and explains the calculation in the public headline.
 * A missing cell invalidates the import instead of silently changing the denominator. */
export function completePaperScores(rows: PaperComponents[], formula: Formula): LeaderboardRow[] {
  const keys = formula.keys;
  if (!rows.length || !keys.length || keys.some((k) => !k) || new Set(keys).size !== keys.length)
    throw new Error('Empty table or invalid component list');
  if (formula.kind !== 'rate' && keys.length < 2) throw new Error('Expected multiple components');
  if (formula.kind === 'rate' && (!Number.isSafeInteger(formula.denominator) || formula.denominator <= 0))
    throw new Error('Invalid number of observations');
  if (formula.kind === 'weightedGeometricMean') {
    const w = formula.weights;
    if (
      w.length !== keys.length ||
      w.some((x) => !Number.isFinite(x) || x <= 0) ||
      Math.abs(w.reduce((s, x) => s + x, 0) - 1) > 1e-12
    )
      throw new Error('Invalid geometric mean weights');
  }
  return rows.map((row) => {
    const values = keys.map((key) => {
      if (!Object.hasOwn(row.metrics, key) || !Number.isFinite(row.metrics[key]))
        throw new Error('Missing component ' + key + ' for ' + row.model);
      return row.metrics[key];
    });
    let score: number;
    switch (formula.kind) {
      case 'mean':
        score = values.reduce((sum, value) => sum + value, 0) / keys.length;
        break;
      case 'rate': {
        const total = values.reduce((sum, value) => sum + value, 0);
        if (values.some((v) => !Number.isSafeInteger(v) || v < 0) || total > formula.denominator)
          throw new Error('Invalid event counts for ' + row.model);
        score = (100 * total) / formula.denominator;
        break;
      }
      case 'weightedGeometricMean':
        if (values.some((v) => v < 0)) throw new Error('Negative component in a geometric mean');
        score = values.reduce((p, v, i) => p * Math.pow(v, formula.weights[i]), 1);
        break;
    }
    if (!Number.isFinite(score)) throw new Error('Invalid overall result for ' + row.model);
    return { ...row, metrics: { ...row.metrics }, score };
  });
}
