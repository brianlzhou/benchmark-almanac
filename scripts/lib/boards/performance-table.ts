// These React leaderboards ship a JSON object inside the page's main bundle.
// Resolve its current filename from the public page. Read data only.
import { fetchText } from '../util.ts';
import { jsonAfter } from '../html.ts';

export async function performanceTable<T>(url: string): Promise<T[]> {
  const page = await fetchText(url);
  const files = [...page.matchAll(/<script\b[^>]*\bsrc="(\.\/static\/js\/main\.[a-z0-9]+\.js)"/gi)];
  if (files.length !== 1) throw new Error('Expected one main results file at ' + url);
  const source = await fetchText(new URL(files[0][1], url).href);
  const marker = "JSON.parse('";
  const i = source.indexOf(marker + '{"performances":');
  if (i < 0) throw new Error('Missing performances at ' + url);
  const data = jsonAfter<{ performances: T[]; models: unknown[] }>(source.slice(i), marker);
  if (!data.performances.length || data.performances.length !== data.models.length) throw new Error('Incomplete results at ' + url);
  return data.performances;
}
