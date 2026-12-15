// These project tables publish percentages as plain decimal values on a 0–100 scale.
// Reject placeholders, footnotes and shifted cells instead of parsing a numeric prefix.
import { markdownTables } from './github-markdown.ts';

export function checkModel(name: string): void {
  if (!name.trim() || /^(?:average|overall|total|human|random|mean|oracle|baseline)\b/i.test(name.trim())) {
    throw new Error('Unexpected non-model row');
  }
}

export function percentage(cell: string): number {
  if (!/^\d+(?:\.\d+)?$/.test(cell) || Number(cell) > 100) throw new Error(`Invalid percentage: ${cell}`);
  return Number(cell);
}

export function billions(cell: string): number | undefined {
  if (cell === '-' || cell === '—') return undefined;
  if (!/^\d+(?:\.\d+)?B$/.test(cell) || !Number.isFinite(Number.parseFloat(cell)) || Number.parseFloat(cell) <= 0) throw new Error(`Invalid parameter count: ${cell}`);
  return Number.parseFloat(cell);
}

// Accept exactly one table under the named level-two heading. Other README sections can
// contain examples, baselines or results for entirely different benchmarks.
export function readmeBoard(source: string, heading: string, header: string): string[][] {
  const sections = source.replace(/<!--[\s\S]*?-->/g, '').replace(/\r\n/g, '\n').split(/^## /m);
  const matches = sections.slice(1).filter(section => section.startsWith(heading + '\n'));
  if (matches.length !== 1) throw new Error(`Missing or ambiguous ${heading} section`);
  const found = markdownTables(matches[0]);
  if (found.length !== 1 || found[0][0].join('|') !== header) throw new Error(`Unexpected ${heading} columns`);
  const [head, ...rows] = found[0];
  if (rows.some(row => row.length !== head.length)) throw new Error(`Malformed ${heading} row`);
  return rows;
}
