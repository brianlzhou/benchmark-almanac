import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { parseCsv } from '../util.ts';

export function requireBoard(condition: unknown, detail: string): asserts condition {
  if (!condition) throw new Error('Review published leaderboard: ' + detail);
}

export function value(x: unknown, low = 0, high = 100): number {
  requireBoard(typeof x === 'number' || (typeof x === 'string' && /^-?\d+(?:\.\d+)?$/.test(x)), 'missing or invalid number');
  const v = Number(x);
  requireBoard(Number.isFinite(v) && v >= low && v <= high, 'number outside range');
  return v;
}

export function count(x: unknown, high = Number.MAX_SAFE_INTEGER) {
  const n = value(x, 0, high);
  requireBoard(Number.isSafeInteger(n), 'noninteger count');
  return n;
}

export function percent(s: string) {
  requireBoard(s.endsWith('%'), 'missing percentage sign');
  return value(s.slice(0, -1));
}

export function unique<T extends LeaderboardRow>(rows: T[], min: number): T[] {
  const keys = new Set<string>();
  for (const r of rows) {
    const key = JSON.stringify([r.model, r.harness, r.setting]);
    requireBoard(r.model.trim() === r.model && r.model && !keys.has(key), 'model, harness or setting');
    keys.add(key);
  }
  requireBoard(rows.length >= min, 'coverage fell below ' + min + ' rows');
  return rows;
}

// Each supported CSV uses one physical line per row, with quoted commas in free-text fields.
export function csvBoard(body: string, header: string) {
  const [first, ...lines] = body.trimEnd().split(/\r?\n/);
  requireBoard(first === header, 'CSV columns');
  const width = header.split(',').length;
  const shape = new RegExp('^(?:"(?:[^"]|"")*"|[^,"]*)(?:,(?:"(?:[^"]|"")*"|[^,"]*))*$');
  for (const line of lines) {
    requireBoard(shape.test(line) && line.replace(/"(?:[^"]|"")*"/g, '').split(',').length === width, 'CSV row');
  }
  const parsed = parseCsv(body);
  requireBoard(parsed.length === lines.length, 'incomplete CSV rows');
  return parsed;
}

export function mdBoard(body: string, header: string[]) {
  const lines = body.split(/\r?\n/);
  const cells = (line: string) => line.trim().slice(1, -1).split('|').map(s => s.trim().replaceAll('**', ''));
  const matches = lines.flatMap((s, i) => /^\|.*\|\s*$/.test(s) && JSON.stringify(cells(s)) === JSON.stringify(header) ? [i] : []);
  requireBoard(matches.length === 1, header.join(', '));
  const index = matches[0];
  requireBoard(/^\|[-: |]+\|\s*$/.test(lines[index + 1]) && cells(lines[index + 1]).length === header.length, 'table separator');
  const table: string[][] = [];
  for (let i = index + 2; i < lines.length && lines[i].trim(); i++) {
    requireBoard(/^\|.*\|\s*$/.test(lines[i]), 'Markdown row boundary');
    const row = cells(lines[i]);
    requireBoard(row.length === header.length, 'Markdown column count');
    table.push(row);
  }
  return table;
}

export function javascriptData(body: string, variable: string) {
  const clean = body.replace(/^\s*\/\/[^\r\n]*[\r\n]+/, '').trim();
  const prefix = variable + ' = ';
  requireBoard(clean.startsWith(prefix) && clean.endsWith(';'), variable + ' envelope');
  // Never execute downloaded code.
  return JSON.parse(clean.slice(prefix.length, -1));
}
