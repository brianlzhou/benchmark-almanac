import type { LeaderboardRow } from '../../leaderboards/types.ts';

export function requireSummary(value: unknown, name: string): asserts value {
  if (!value) throw new Error(name + ' changed. Check the source before refreshing scores.');
}

export function numberIn(cell: string, lo = 0, hi = 100): number {
  requireSummary(typeof cell === 'string' && /^\d+(?:\.\d+)?$/.test(cell), 'Number');
  const n = Number(cell);
  requireSummary(Number.isFinite(n) && lo <= n && n <= hi, 'Range');
  return n;
}

export function count(cell: string, max: number): number {
  requireSummary(/^\d+$/.test(cell), 'Count');
  return numberIn(cell, 0, max);
}

export function percentage(cell: string): number {
  requireSummary(cell.endsWith('%'), 'Percentage');
  return numberIn(cell.slice(0, -1));
}

// Both CSV feeds currently contain only unquoted cells. A quoted field needs a full CSV parser.
export function plainCsv(text: string, header: string): string[][] {
  const [first, ...body] = text.replace(/\r?\n$/, '').split(/\r?\n/);
  requireSummary(first === header && !text.includes('"'), header);
  const width = header.split(',').length;
  return body.map((s) => {
    const cells = s.split(',');
    requireSummary(cells.length === width && cells.every((x) => x === x.trim()), 'CSV layout');
    return cells;
  });
}

export function markdownRows(text: string, header: string[]): string[][] {
  const lines = text.split(/\r?\n/);
  const cells = (s: string) => s.trim().slice(1, -1).split('|').map((x) => x.trim().replaceAll('**', ''));
  const matches = lines.flatMap((s, i) =>
    /^\|.+\|\s*$/.test(s) && JSON.stringify(cells(s)) === JSON.stringify(header) ? [i] : []);
  requireSummary(matches.length === 1, header.join(', '));
  const start = matches[0];
  requireSummary(/^\|[-: |]+\|\s*$/.test(lines[start + 1]) && cells(lines[start + 1]).length === header.length, 'Table separator');
  const out: string[][] = [];
  for (let i = start + 2; i < lines.length && lines[i].trim(); i++) {
    requireSummary(/^\|.+\|\s*$/.test(lines[i]), 'Markdown layout');
    const row = cells(lines[i]);
    requireSummary(row.length === header.length && row.every(Boolean), 'Markdown row');
    out.push(row);
  }
  return out;
}

export function checked(rows: LeaderboardRow[], minimum: number): LeaderboardRow[] {
  const seen = new Set<string>();
  for (const row of rows) {
    const key = JSON.stringify([row.model.toLowerCase(), row.setting, row.harness]);
    requireSummary(row.model.trim() && !seen.has(key) && Number.isFinite(row.score), 'System or score');
    seen.add(key);
  }
  requireSummary(rows.length >= minimum, 'Published coverage');
  return rows;
}
