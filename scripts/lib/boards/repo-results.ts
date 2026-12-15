// Tables published with benchmark repositories. A different schema needs review before import.
import { markdownTables } from './github-markdown.ts';
import { guardW4Snapshot } from './lb-w4-hf-util.ts';
import { guardFrontierSnapshot } from './lb-w4-webb-snapshot.ts';

// W4 covers labels such as "Gemini 2.0 Flash Lite". The web guard also
// recognizes spellings such as "Sonnet 3.5".
export function guardRepoSnapshot(model: string): string {
  return guardFrontierSnapshot(guardW4Snapshot(model));
}

export function resultTable(body: string, columns: string[]): string[][] {
  const found = markdownTables(body).filter(([headers]) =>
    headers.length === columns.length && headers.every((h, i) => h === columns[i]));
  if (found.length !== 1 || found[0].length < 2) throw new Error('Expected one results table with ' + columns.join(', '));
  const rows = found[0].slice(1);
  if (rows.some(r => r.length !== columns.length)) throw new Error('Changed results columns');
  return rows;
}

export function decimal(cell: string): number {
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(cell)) throw new Error('Invalid numeric cell: ' + cell);
  const value = Number(cell.replace(/%$/, ''));
  if (!Number.isFinite(value)) throw new Error('Nonfinite result');
  return value;
}

export function percent(cell: string): number {
  const n = decimal(cell);
  if (n < 0 || n > 100) throw new Error('Percentage out of range');
  return n;
}
