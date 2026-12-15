// Guards for the project result tables. Do not coerce blanks, partial numbers or changed units.
import { createHash } from 'node:crypto';
import { markdownTables } from './github-markdown.ts';
import { fetchBytes, fetchText } from '../util.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

export async function checkProjectImage(url: string, expected: string): Promise<void> {
  const bytes = Buffer.from(await fetchBytes(url));
  if (createHash('sha256').update(bytes).digest('hex') !== expected) throw new Error('Results image changed: ' + url);
}

export async function readmeRows(
  feed: string, markers: string[], header: string[], minimum: number,
  currentEdition?: RegExp,
): Promise<string[][]> {
  const body = await fetchText(feed);
  if (markers.some(m => !body.includes(m))) throw new Error('Project or edition changed: ' + feed);
  if (currentEdition && !currentEdition.test(body)) throw new Error('Unsupported edition: ' + feed);
  const matches = markdownTables(body.replace(/<!--[\s\S]*?-->/g, '')).filter(([h]) => h.join('|') === header.join('|'));
  if (matches.length !== 1) throw new Error('Expected one results table: ' + feed);
  const rows = matches[0].slice(1);
  if (rows.length < minimum || rows.some(r => r.length !== header.length || r.some(v => !v))) {
    throw new Error('Incomplete results table: ' + feed);
  }
  return rows;
}

export function value(cell: string, min = 0, max = 100): number {
  const n = Number(cell);
  if (!/^-?\d+(?:\.\d+)?$/.test(cell) || !Number.isFinite(n) || n < min || n > max) {
    throw new Error('Invalid result cell: ' + cell);
  }
  return n;
}

export function day(cell: string): string {
  if (!/^\d{4}-\d\d-\d\d$/.test(cell) || new Date(cell).toISOString().slice(0, 10) !== cell) {
    throw new Error('Invalid date: ' + cell);
  }
  return cell;
}

export function distinct(rows: LeaderboardRow[]): LeaderboardRow[] {
  const seen = new Set<string>();
  for (const r of rows) {
    const id = JSON.stringify([r.model, r.setting]);
    if (!r.model || seen.has(id)) throw new Error('Missing or duplicate model and setting: ' + id);
    seen.add(id);
  }
  if (!rows.length) throw new Error('No eligible project results');
  return rows;
}
