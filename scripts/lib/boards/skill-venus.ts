// Skill-Venus v1 compares task execution and retrieval on two different benchmarks.
// A second table in the Table 2 figure belongs to a different dataset. Pin each reviewed grid.
import { createHash } from 'node:crypto';
import { paperHtml } from './arxiv-throttled.ts';
import { paperTables } from './arxiv-span-tables.ts';

export const VENUS_PAPER = 'https://arxiv.org/html/2611.38132v1';
const digests = {
  access: 'e17c9d98bd169056560b', // Table 1, 250 executable tasks
  retrieval: '1d2a93fb66b7fe9b2e65', // Table 2, 1,000 queries
  execution: '234d9fada28aad26028f', // Table 4, first benchmark only
  sizes: '04bb6530573ffaae7167', // Table 5, both benchmarks
};
export async function venusTables() {
  const tables = new Map<string, string[][]>();
  for (const table of paperTables(await paperHtml(VENUS_PAPER))) {
    const grid = table.map(row => row.map(cell => cell.text));
    const key = createHash('sha256').update(JSON.stringify(grid)).digest('hex').slice(0, 20);
    if (!Object.values(digests).includes(key)) continue;
    if (tables.has(key)) throw new Error('Duplicate Skill-Venus result table');
    tables.set(key, grid);
  }
  return (name: keyof typeof digests) => {
    const grid = tables.get(digests[name]);
    if (!grid) throw new Error('Check the Skill-Venus ' + name + ' table');
    return grid;
  };
}

export function venusNumber(token: string): number {
  if (!/^[+-]?\d+\.\d{2}$/.test(token)) throw new Error('Unexpected Skill-Venus value: ' + token);
  return Number(token);
}
