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

// Some boards publish standings without run dates. A larger table can still drop
// an entire setting. Require every prior identity, including unlisted entries.
export function checkRetainedParticipants(before: Snapshot, next: Snapshot) {
  const incoming = counts(next);
  for (const [key, count] of counts(before)) {
    if ((incoming.get(key) ?? 0) < count) throw new Error('Leaderboard lost a participant or setting');
  }
}

/** Check the stored run date, not the release date in matched rows. An unlisted
 * name may become a catalog ID through the explicit rematch path. */
export function checkRetainedRuns(before: Snapshot, next: Snapshot, today: string, mode: true | 'submissions' = true) {
  for (const section of ['rows', 'others'] as const) {
    const runs = (snapshot: Snapshot) => {
      const result = new Map<string, { day: string; row: Entry }>();
      for (const row of snapshot[section] ?? []) {
        const key = JSON.stringify(row.slice(0, 4));
        const day = section === 'rows' ? (row[9] as { run?: string } | undefined)?.run : row[5];
        if (typeof day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(day) || day > today ||
            !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day)
          throw new Error('Invalid or future leaderboard run date');
        if (result.has(key)) throw new Error('Ambiguous participant or setting');
        result.set(key, { day, row });
      }
      return result;
    };
    const incoming = runs(next);
    for (const [key, { day, row }] of runs(before)) {
      const fresh = incoming.get(key);
      if (!fresh) throw new Error('Leaderboard lost a participant or setting');
      if (fresh.day < day) throw new Error('Leaderboard run date moved backwards');
      if (mode === 'submissions') {
        if (fresh.day !== day) throw new Error('Submission date changed');
        // New fields may be filled. Never replace a published count, link,
        // verified mark or team with a different value or a blank.
        for (const col of [8, 9]) {
          const values = fresh.row[col] as Record<string, unknown> | null;
          for (const [field, old] of Object.entries(row[col] ?? {})) {
            if (JSON.stringify(values?.[field]) !== JSON.stringify(old))
              throw new Error('Submission changed or lost a published field');
          }
        }
      }
    }
  }
}
