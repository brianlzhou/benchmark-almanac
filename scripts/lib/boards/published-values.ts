import { fetchText } from '../util.ts';

export function requireField(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Review leaderboard ' + field);
}

// Read the data as text. Finish every request before the next board's field watch starts.
export async function readPublicFiles(...urls: string[]): Promise<string[]> {
  const files = await Promise.allSettled(urls.map(url => fetchText(url, { redirect: 'error' }, 2, 20_000)));
  return files.map(file => {
    if (file.status === 'rejected') throw file.reason;
    return file.value;
  });
}

export function requireText(input: string, fields: string[]) {
  const text = input.replace(/\s+/g, ' ');
  for (const field of fields) requireField(text.includes(field), field);
}

// JSON.parse normally keeps the last duplicate key and silently rounds long decimals.
// Count colons outside strings and compare each parsed number with its original digits.
export function publishedJSON(text: string): unknown {
  let keys = 0, seen = 0;
  for (const token of text.matchAll(/"(?:[^"\\]|\\.)*"|:/g)) if (token[0] === ':') keys++;
  const data: unknown = JSON.parse(text, (_, value, context?: { source?: string }) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) seen += Object.keys(value).length;
    if (typeof value === 'number') {
      const raw = context?.source?.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
      requireField(Number.isFinite(value) && raw === String(value), 'number precision');
    }
    return value;
  });
  requireField(keys === seen, 'duplicate field');
  return data;
}

export function percent(n: unknown): number {
  requireField(typeof n === 'number' && n >= 0 && n <= 100, 'percentage');
  return n;
}

// A source can round a percentage to one decimal place. Check whether the
// published task count permits that rate, without replacing its original digits.
export function checkRate(rate: number, count: number) {
  const passes = rate * count / 100;
  requireField(Math.abs(Math.round(passes) - passes) <= count * 0.0005 + 1e-9, 'task count or percentage scale');
}

// Read one assignment with one literal row per line. The caller restricts the row grammar.
export function literalRows(script: string, name: string): string[] {
  const start = 'const ' + name + ' = [';
  const chunks = script.split(start);
  requireField(chunks.length === 2, name + ' data');
  const end = /^\s*\];\s*$/m.exec(chunks[1]);
  requireField(end, name + ' end');
  return chunks[1].slice(0, end.index).trim().split(/\r?\n/).map(line => line.trim());
}
