// Fixed research tables. Locate the reviewed grid by its normalized cells, including the headers.
// A changed column, footnote or row must be reviewed before it can update the board.
import { createHash } from 'node:crypto';
import { tables } from '../html.ts';
import { fetchText } from '../util.ts';
import { grid } from './arxiv-span-tables.ts';
import { paperHtml } from './arxiv-throttled.ts';
import { flatInlinePaperTables } from './pb-ac-tables.ts';

export function reviewedTable(grids: string[][][], digest: string): string[][] {
  const matches = grids.filter(rows => createHash('sha256').update(JSON.stringify(rows)).digest('hex').startsWith(digest));
  if (digest.length !== 20 || matches.length !== 1) throw new Error('Missing, duplicated or revised source table ' + digest);
  return matches[0];
}

export async function sourceTable(feed: string, digest: string): Promise<string[][]> {
  const grids = new URL(feed).hostname === 'arxiv.org'
    ? flatInlinePaperTables(await paperHtml(feed))
    : tables(await fetchText(feed)).map(grid);
  return reviewedTable(grids, digest);
}

export function numberIn(cell: string): number {
  const value = cell.trim().replace(/\s*[%†‡]$/, '').replace(/^−/, '-');
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) || !Number.isFinite(Number(value))) {
    throw new Error('Expected a numeric table cell, got ' + cell);
  }
  return Number(value);
}
