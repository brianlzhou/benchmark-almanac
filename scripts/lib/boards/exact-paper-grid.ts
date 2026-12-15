// Select one numbered arXiv table without counting unrelated layout tables.
import { grid, paperTables } from './arxiv-span-tables.ts';
export function exactPaperGrid(html: string, anchor: string): string[][] {
  const pieces = html.split('<figure id="' + anchor + '"');
  if (pieces.length !== 2 || !pieces[1].includes('</figure>')) throw new Error('Missing or repeated paper table ' + anchor);
  const tables = paperTables(pieces[1].split('</figure>')[0]);
  if (tables.length !== 1) throw new Error('Expected a single table at ' + anchor);
  return grid(tables[0]);
}
