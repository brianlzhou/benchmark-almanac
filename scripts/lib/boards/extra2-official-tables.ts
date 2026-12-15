// Exact headers keep an unrelated table, a unit change or a new column from shifting scores.
export function scoredTable(tables: string[][][], header: string): string[][] {
  const matches = tables.filter(t => t[0]?.join('|') === header);
  if (matches.length !== 1 || matches[0].length < 2) throw new Error('Missing or ambiguous results table: ' + header);
  const [columns, ...rows] = matches[0];
  if (rows.some(r => r.length !== columns.length)) throw new Error('Column count changed: ' + header);
  return rows;
}

// Accept only a complete numeric cell. Each importer handles any published unit suffix.
export function value(cell: string, max = Infinity): number {
  const n = Number(cell);
  if (!/^\d+(?:\.\d+)?$/.test(cell) || !Number.isFinite(n) || n > max) throw new Error('Unexpected result: ' + cell);
  return n;
}
