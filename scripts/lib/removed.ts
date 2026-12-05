// Rows a source stops listing stay in the store. The user asked on 2026-12-05 to "preserve old rows and note if
// they've since been deleted": a board that drops a model (the VLA harness's new data file, a board that prunes old
// models) no longer erases the score from the almanac. Each such row keeps its score and gains two dates in its info:
// `seen`, the last read that listed it, and `removed`, the first read that didn't. A later read that lists it again
// replaces it with the fresh row, which carries neither mark.

type Info = Record<string, unknown> & { removed?: string; seen?: string };
/** A stored row: benchmark, model id (or the board's name for an unlisted entry), setting, harness, score, ... */
export type StoredRow = [string, string, string | null, string | null, number, string | null, number | null, number | null, (Record<string, number> | null)?, Info?];

export interface Vanished {
  /** Old matched rows the new read doesn't list, marked removed. */
  rows: StoredRow[];
  /** Old unlisted entries the new read doesn't list, marked removed. */
  others: StoredRow[];
  /** How many rows lost their place on the board in this read. */
  removed: number;
  /** How many rows marked removed came back in this read. */
  restored: number;
}

/**
 * Who a row is: its model (or unlisted name), setting, harness and other source. An unlisted entry whose name now
 * names a model counts as that model, so a model record added since the last read doesn't make its old entry look
 * deleted. `place` gives the model id and setting for such a name, or undefined.
 */
export function rowKey(r: StoredRow, unlisted: boolean, place?: (name: string, setting: string | null) => { id: string; setting: string | null } | undefined): string {
  const hit = unlisted ? place?.(r[1], r[2]) : undefined;
  const who = hit ? hit.id : unlisted ? `~${r[1]}` : r[1];
  const setting = hit ? hit.setting : r[2];
  return JSON.stringify([who, setting ?? null, r[3] ?? null, r[9]?.source ?? null]);
}

/**
 * The old rows of one board that a successful new read no longer lists, each marked with `removed` (today) and
 * `seen` (the board's last read), keeping marks it already had. The caller adds them back beside the new rows.
 */
export function vanished(
  old: { rows: StoredRow[]; others: StoredRow[] },
  fresh: { rows: StoredRow[]; others: StoredRow[] },
  opts: { today: string; seen: string; place?: (name: string, setting: string | null) => { id: string; setting: string | null } | undefined },
): Vanished {
  const listed = new Set([...fresh.rows.map((r) => rowKey(r, false)), ...fresh.others.map((r) => rowKey(r, true))]);
  const out: Vanished = { rows: [], others: [], removed: 0, restored: 0 };
  const mark = (r: StoredRow): StoredRow => {
    const info = r[9] ?? {};
    if (!info.removed) out.removed++;
    const marked: Info = { ...info, seen: info.seen ?? opts.seen, removed: info.removed ?? opts.today };
    return [r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8] ?? null, marked];
  };
  for (const [list, unlisted, into] of [[old.rows, false, out.rows], [old.others, true, out.others]] as const) {
    for (const r of list) {
      if (listed.has(rowKey(r, unlisted, opts.place))) {
        if (r[9]?.removed) out.restored++;
        continue;
      }
      into.push(mark(r));
    }
  }
  return out;
}
