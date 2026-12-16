// These fixed-result tables have stable figure IDs. Select by ID and verify the
// version, caption and dimensions before interpreting a column as a score.
import { grid, paperTables } from './arxiv-span-tables.ts';
import { numberCell } from './arxiv-throttled.ts';

export function requireTable(ok: unknown, context: string): asserts ok {
  if (!ok) throw new Error('Unexpected paper table in ' + context);
}

export function publishedGrid(html: string, paper: string, id: string, caption: string, height: number, width: number) {
  const where = paper + '#' + id;
  const chunks = html.split('id="' + id + '"');
  requireTable(chunks.length === 2 && html.includes('arXiv:' + paper + 'v1 ['), where);
  const end = chunks[1].indexOf('</figure>');
  requireTable(end > 0, where);
  const figure = chunks[1].slice(0, end);
  const label = figure.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1];
  requireTable(label?.replace(/\s+/g, ' ').includes(caption), where);
  const tables = paperTables(figure);
  requireTable(tables.length === 1, where);
  const rows = grid(tables[0]);
  requireTable(rows.length === height && rows.every(r => r.length === width && Array.from(r).every(c => typeof c === 'string')), where);
  return rows;
}

export function boundedNumber(value: string, max = 100) {
  const n = numberCell(value);
  requireTable(n >= 0 && n <= max, 'number range');
  return n;
}
