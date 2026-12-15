import { createHash } from 'node:crypto';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

// The December 8 page has the same runs but would drop all 22 confidence
// intervals. Both spreads describe mean result score, never Pass@5.
type Spread = { scoreSd: number; scoreCi95?: number };
const title = 'Avg Result Score (%) Mean Result Score across tasks: Outcome (65%) + Quality (35%), shown with ';

export function flutterSpread(id: string, heading: string, m: Spread): number {
  if (!Number.isFinite(m.scoreSd) || m.scoreSd < 0 || m.scoreSd > 1)
    throw new Error('Invalid Flutter Bench standard deviation');
  if (id === 'flutterbench-baseline-2026-12-11' && heading === title + 'its 95% confidence interval (± 95% CI).' &&
      typeof m.scoreCi95 === 'number' && Number.isFinite(m.scoreCi95) && m.scoreCi95 >= 0 && m.scoreCi95 <= 1)
    return m.scoreCi95;
  throw new Error('Check Flutter Bench snapshot and uncertainty column');
}

// The source republishes a fixed baseline. A same-size substitution of a model,
// task version or per-task metric must trigger a review even if Pass@5 matches.
export function checkFlutterBaseline(id: string, rows: LeaderboardRow[]): void {
  const expected = 'a87bb7a9f3897a3d2922a475f04f60c990e154f97ead7f5a88e0199f67c07a15';
  const facts = rows.map(r => JSON.stringify([r.model, r.harness, r.setting, r.date, r.score, r.cost,
    Object.keys(r.metrics ?? {}).sort().map(k => [k, r.metrics![k]])])).sort();
  if (id !== 'flutterbench-baseline-2026-12-11' || createHash('sha256').update(facts.join('\n')).digest('hex') !== expected)
    throw new Error('Flutter Bench baseline measurements changed');
}
