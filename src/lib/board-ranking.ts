import { boardScore } from './format.ts';
import { sharedRanks } from './score-eligibility.ts';
import { phailBoards } from './phail.ts';

type Row = { value: number };

type Entry = { model?: string; product?: string };

/** Identical names can refer to different snapshots or to a hosted product and its underlying model. */
export function publishedKey(run: Entry, label: string) {
  return JSON.stringify([label, run.model, run.product]);
}

/** Keep a single run intact so that costs and task scores always belong to the selected result. */
export function bestPublishedEntries<T extends Row & Entry>(
  runs: readonly T[],
  label: (row: T) => string,
  better: 'lower' | 'higher',
) {
  const best = new Map<string, T>();
  for (const run of runs) {
    const key = publishedKey(run, label(run));
    const prior = best.get(key);
    if (!prior || (better === 'lower' ? run.value < prior.value : run.value > prior.value)) best.set(key, run);
  }
  return best;
}

/** Each view already has one row per entry, best first, in its own score direction. */
export function sharedLead(rows: readonly Row[], unit: string, what: 'models' | 'entries' | 'products') {
  if (rows.length < 2 || rows[0].value !== rows[1].value) return undefined;
  let n = 2;
  while (n < rows.length && rows[n].value === rows[0].value) n++;
  return `${n} ${what} share the top score of ${boardScore(rows[0].value, unit)}`;
}

// PhAIL reports the full range of ranks the measurements support. The range
// applies to the official board, including policies without a catalog record.
export function boardRanks(rows: readonly (Row & { benchmark?: string; source?: string; metrics?: Record<string, number> })[]) {
  const ranks = sharedRanks(rows.map(row => row.value));
  const id = rows[0]?.benchmark;
  if (!id || !Object.hasOwn(phailBoards, id) || !rows.every(r => r.benchmark === id && r.source === 'leaderboard')) return ranks;
  return rows.map(({ metrics }, i) => {
    const lo = metrics?.rankLow, hi = metrics?.rankHigh;
    if (!lo || !hi || !Number.isInteger(lo) || !Number.isInteger(hi) || lo < 1 || hi < lo) return ranks[i];
    return lo === hi ? lo : `${lo}–${hi}`;
  });
}
