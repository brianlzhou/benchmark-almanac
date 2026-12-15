// First-party results tables. A shifted column can still contain valid percentages.
// Check the complete heading, including column groups, before reading any numbers.
import { tables, type Cell } from '../html.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

export type Header = (string | [label: string, across: number, down?: number])[][];
interface TableSpec {
  header: Header;
  width: number;
  min: number;
  groupLabels?: readonly string[];
}

export function projectTable(html: string, spec: TableSpec): string[][] {
  function matches(cells: Cell[], expected: Header[number]): boolean {
    return cells.length === expected.length && expected.every((field, j) => {
      const [name, across = 1, down = 1] = typeof field === 'string' ? [field] : field;
      const c = cells[j];
      return c.text === name && Number(c.attrs.colspan ?? 1) === across && Number(c.attrs.rowspan ?? 1) === down;
    });
  }
  const candidates = tables(html.replace(/<!--[\s\S]*?-->/g, ''))
    .map((t) => t.filter((r) => r.length))
    .filter((t) => spec.header.every((h, i) => matches(t[i] ?? [], h)));
  if (candidates.length !== 1) throw new Error('Expected one matching results table, found ' + candidates.length);
  const rows: string[][] = [];
  for (const cells of candidates[0].slice(spec.header.length)) {
    if (cells.length === 1 && spec.groupLabels?.includes(cells[0].text)) continue;
    if (cells.length !== spec.width || cells.some((c) => Number(c.attrs.colspan ?? 1) !== 1 || Number(c.attrs.rowspan ?? 1) !== 1)) {
      throw new Error('Results table changed width');
    }
    rows.push(cells.map((c) => c.text));
  }
  if (rows.length < spec.min) throw new Error('Incomplete results table');
  return rows;
}

export function decimal(s: string, max = 100): number {
  if (!/^(?:\d+|\d*\.\d+)$/.test(s) || !Number.isFinite(Number(s)) || Number(s) > max) {
    throw new Error('Invalid measurement ' + s.slice(0, 45));
  }
  return Number(s);
}

// Keep model and evaluation setting together. A broken merge or a hidden copy of
// the mobile table must not be able to count the same result twice.
export function projectRows(rows: string[][], parse: (row: string[]) => LeaderboardRow): LeaderboardRow[] {
  const seen = new Set<string>();
  const parsed = rows.map((row) => {
    const r = parse(row);
    const key = JSON.stringify([r.model, r.setting]);
    if (!r.model.trim() || /^(?:human|random|chance|oracle|baseline|average|overall|total|model|[-—]+)(?:\s|$)/i.test(r.model) || seen.has(key)) {
      throw new Error('Invalid or duplicate model and setting ' + key);
    }
    seen.add(key);
    return r;
  });
  // All of these percentage tables already contain scores above one.
  if (parsed.every((r) => r.score <= 1)) throw new Error('Check the results scale');
  return parsed;
}

export function byColumn(row: string[], keys: readonly string[], first: number): Record<string, number> {
  return Object.fromEntries(keys.map((key, i) => [key, decimal(row[first + i])]));
}
