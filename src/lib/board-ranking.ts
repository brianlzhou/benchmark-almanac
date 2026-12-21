import { boardScore } from './format.ts';
import { sharedRanks } from './score-eligibility.ts';

type Row = { value: number };

/** Each view already has one row per entry, best first, in its own score direction. */
export function sharedLead(rows: readonly Row[], unit: string, what: 'models' | 'entries' | 'products') {
  if (rows.length < 2 || rows[0].value !== rows[1].value) return undefined;
  let n = 2;
  while (n < rows.length && rows[n].value === rows[0].value) n++;
  return `${n} ${what} share the top score of ${boardScore(rows[0].value, unit)}`;
}

export function boardRanks(rows: readonly Row[]) {
  return sharedRanks(rows.map(row => row.value));
}
