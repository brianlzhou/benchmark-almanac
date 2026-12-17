type Entry = readonly [string, string, string | null, string | null, ...unknown[]];
type Snapshot = { rows: readonly Entry[]; others?: readonly Entry[] };

function counts(snapshot: Snapshot) {
  const totals = new Map<string, number>();
  function record([board, model, setting, harness]: Entry, prefix: string) {
    // Use the same identity fields and empty settings as first-seen.ts.
    // A score, a cost and a position can change on each read.
    const key = JSON.stringify([board, prefix + model, setting ?? '', harness ?? '']);
    totals.set(key, (totals.get(key) ?? 0) + 1);
  }
  for (const row of snapshot.rows) record(row, '');
  for (const row of snapshot.others ?? []) record(row, '~');
  return totals;
}

/** Run after model and setting resolution. Do not coalesce older ambiguous entries. */
export function boardDuplicates(before: Snapshot, next: Snapshot) {
  const prior = counts(before);
  const duplicates: { key: string; before: number; now: number }[] = [];
  for (const [key, now] of counts(next)) {
    if (now > 1) duplicates.push({ key, before: prior.get(key) ?? 0, now });
  }
  return duplicates;
}

export function checkBoardIdentities(before: Snapshot, next: Snapshot) {
  const ambiguous = boardDuplicates(before, next);
  const added = ambiguous.filter(group => group.now > group.before);
  if (added.length) {
    const { key, before, now } = added[0];
    const [board, model] = JSON.parse(key) as string[];
    const entry = model.startsWith('~') ? 'unlisted entry' : model;
    throw new Error(board + ' has ' + added.length + ' new or enlarged duplicate groups (' + entry + ', ' + before + ' to ' + now + ')');
  }
  return ambiguous.length;
}
