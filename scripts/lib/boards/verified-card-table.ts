import { createHash } from 'node:crypto';
import { tables, text } from '../html.ts';
import { fetchText } from '../util.ts';

const digest = (value: string) => createHash('sha256').update(value).digest('hex');

// The page layout may change. A different comparison, table or evaluation method needs review.
export async function verifyCardTable(
  url: string, label: string, method: string, hash: string,
  section?: { from: string; until: string; hash: string },
): Promise<void> {
  const html = await fetchText(url);
  const plain = text(html);
  const matches = tables(html).filter(grid => grid.some(row => row[0]?.text === label));
  if (matches.length !== 1 || !plain.includes(method)) throw new Error('Missing or changed comparison: ' + label);
  const grid = matches[0].map(row => row.map(cell => cell.text));
  if (digest(JSON.stringify(grid)) !== hash) throw new Error('Review revised results for ' + label);
  if (!section) return;
  const start = plain.indexOf(section.from);
  const end = plain.indexOf(section.until, start);
  if (start < 0 || end <= start || digest(plain.slice(start, end).trim()) !== section.hash)
    throw new Error('Review revised section: ' + section.from);
}
