// Project leaderboards with fixed columns. Fail before a shifted or empty field can become a score.
export function resultCells(tables: string[][][], headers: string[], label: string): string[][] {
  const matches = tables.filter(t => headers.every((h, i) => t[i]?.join('|') === h));
  if (matches.length !== 1) throw new Error(label + ': expected one table with the published headers');
  return matches[0].slice(headers.length);
}

export function readScore(cell: string, max = 100, min = 0): number {
  const value = Number(cell);
  if (!/^\d+(?:\.\d+)?$/.test(cell) || !Number.isFinite(value) || value < min || value > max) throw new Error('Invalid result cell: ' + cell);
  return value;
}

export function scoreColumns(keys: string[], values: string[], max = 100, min = 0): Record<string, number> {
  if (keys.length !== values.length) throw new Error('Unexpected result width for ' + keys.join(', '));
  return Object.fromEntries(keys.map((key, j) => [key, readScore(values[j], max, min)]));
}
