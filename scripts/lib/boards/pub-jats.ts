// Europe PMC returns Journal Article Tag Suite XML. Select one named table by its enclosing
// table-wrap. Inline formulae, graphics, captions and proximity to other tables cannot change its index.
import { tables } from '../html.ts';
import { grid } from './arxiv-span-tables.ts';

export function jatsTable(xml: string, id: string, rows: number, columns: number): string[][] {
  const wraps = [...xml.matchAll(/<table-wrap\s+([^>]+)>([\s\S]*?)<\/table-wrap>/g)]
    .filter(m => m[1].includes('id="' + id + '"'));
  if (wraps.length !== 1) throw new Error('Missing or duplicate journal table ' + id);
  const body = wraps[0][2].replace(/<(t[dh])\b([^>]*?)\/>/g, '<$1$2></$1>');
  const matches = tables(body);
  if (matches.length !== 1) throw new Error('Expected one table in ' + id);
  const cells = grid(matches[0]);
  if (cells.length !== rows || cells.some(r => r.length !== columns)) throw new Error('Changed dimensions in ' + id);
  return cells;
}

export function publishedNumber(value: string, max = Infinity): number {
  if (!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value)) || Number(value) > max) {
    throw new Error('Invalid journal result ' + value);
  }
  return Number(value);
}
