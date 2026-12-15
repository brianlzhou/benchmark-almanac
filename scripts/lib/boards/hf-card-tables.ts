// Exact headers distinguish result tables from dataset viewers, counts and evaluation examples.
import { tables } from '../html.ts';

export function cardTable(source: string, header: string[]): string[][] {
  const candidates = tables(source).map(t => t.map(r => r.map(c => c.text)))
    .filter(t => t[0]?.length === header.length && header.every((label, i) => t[0][i] === label));
  if (candidates.length !== 1) throw new Error('Missing or ambiguous result table: ' + header.join(', '));
  return candidates[0].slice(1);
}

export function cardNumber(cell: string, upper = Infinity): number {
  if (!/^\d+(?:\.\d+)?$/.test(cell) || !Number.isFinite(Number(cell)) || Number(cell) > upper) {
    throw new Error('Invalid result cell: ' + cell);
  }
  return Number(cell);
}
