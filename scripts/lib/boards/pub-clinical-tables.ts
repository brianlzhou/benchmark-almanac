// PubMed Central assigns IDs to table sections, including when the article also uses tables for equations.
import { tables } from '../html.ts';
import { grid } from './arxiv-span-tables.ts';

export function pmcTable(body: string, id: string, rows: number, cols: number): string[][] {
  const section = body.split('id="' + id + '"')[1]?.split('</section>')[0];
  if (!section) throw new Error('Missing PMC table section ' + id);
  const items = tables(section);
  if (items.length !== 1) throw new Error('Expected one table in section ' + id);
  const data = grid(items[0]).filter(row => row.some(Boolean));
  if (data.length !== rows || data.some(row => row.length !== cols)) {
    throw new Error('Changed PMC table dimensions in ' + id);
  }
  return data;
}

export function fraction(cell: string): number {
  if (!/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(cell)) throw new Error('Expected a 0–1 score, got ' + cell);
  return Number(cell);
}
