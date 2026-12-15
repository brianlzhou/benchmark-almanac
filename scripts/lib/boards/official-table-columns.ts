// Tables that publish a fixed set of columns. Reject layout changes and blank cells instead of
// reading an adjacent measure, the first number in a range, or a missing score as zero.
export function resultRows(tables: string[][][], header: string): string[][] {
  const matches = tables.filter(t => t[0]?.join('|') === header);
  if (matches.length !== 1) throw new Error(`Expected one table with columns ${header}, found ${matches.length}`);
  const [head, ...rows] = matches[0];
  if (!rows.length || rows.some(row => row.length !== head.length || row.some(value => !value.trim()))) {
    throw new Error(`Missing cells in ${header}`);
  }
  return rows;
}

export function decimal(cell: string, maximum = Infinity): number {
  if (!/^\d+(?:\.\d+)?$/.test(cell) || !Number.isFinite(+cell) || +cell > maximum) {
    throw new Error(`Invalid result ${cell}`);
  }
  return +cell;
}

export function percentage(cell: string): number {
  if (!cell.endsWith('%')) throw new Error(`Expected a percentage, received ${cell}`);
  return decimal(cell.slice(0, -1), 100);
}
