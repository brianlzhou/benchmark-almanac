// These tables put counts or confidence limits in a single cell. Pin the complete
// figure, including the caption and row labels, before interpreting those cells.
import { createHash } from 'node:crypto';
import { paperHtml } from './arxiv-throttled.ts';
import { parseLtxTablesRaw } from './pb2-ax11-tables.ts';

export function verifiedFigure(html: string, anchor: string, digest: string): string {
  const figures = [...html.matchAll(/<figure\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/figure>/gi)]
    .filter(m => m[1] === anchor);
  if (figures.length !== 1 || createHash('sha256').update(figures[0][0]).digest('hex') !== digest)
    throw new Error('Changed or missing paper table ' + anchor);
  return figures[0][0];
}

export async function verifiedResultTable(feed: string, anchor: string, digest: string): Promise<string[][]> {
  const tables = parseLtxTablesRaw(verifiedFigure(await paperHtml(feed), anchor, digest));
  if (tables.length !== 1 || tables[0].rows.length < 2) throw new Error('Unexpected grid in ' + anchor);
  return tables[0].rows;
}
