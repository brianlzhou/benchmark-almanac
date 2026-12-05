import { fetchText } from '../util.ts';
import { tables } from '../html.ts';
// arXiv requests share a 15-second crawl delay across the paper importers in one sync process.
let lastRequest = 0;
export async function paperTables(url: string): Promise<string[][][]> {
  const delay = Math.max(0, lastRequest + 15_000 - Date.now());
  if (delay) await new Promise(r => setTimeout(r, delay));
  lastRequest = Date.now();
  return tables(await fetchText(url)).map(t => t.map(r => r.map(c => c.text)));
}
export function leadingNumber(value: string): number {
  const match = value?.match(/^([+-]?\d+(?:\.\d+)?)/);
  if (!match) throw new Error(`Missing numeric result: ${value}`);
  return Number(match[1]);
}
