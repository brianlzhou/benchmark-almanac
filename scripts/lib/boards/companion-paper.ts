// A revision to any reviewed grid needs another look, including a change to a secondary metric.
import { createHash } from 'node:crypto';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

export function check(ok: unknown, context: string): asserts ok {
  if (!ok) throw new Error('Companion comparison changed: ' + context);
}
export function equal(actual: unknown, expected: unknown, context: string) {
  check(JSON.stringify(actual) === JSON.stringify(expected), context);
}
export function guard(key: string, text: string, digest: string) {
  const hash = createHash('sha256').update(text.replace(/\r\n?/g, '\n').trim()).digest('hex');
  check(hash === digest, key + ' source digest ' + hash);
}
export function num(s: string, high = 100, low = 0) {
  check(/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s) && +s >= low && +s <= high, 'numeric field ' + s);
  return +s;
}
export function pair(keys: string[], values: string[], high = 100, low = 0) {
  check(values.length === keys.length && new Set(keys).size === keys.length, 'metric count');
  return Object.fromEntries(keys.map((key,i) => [key,num(values[i], high, low)]));
}
export function visible(html: string) {
  return html.replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
}
function clean(s: string) {
  // Keep superscript markers and subscript deltas through the snapshot check.
  return s.replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/gi, '')
    .replace(/<[^>]+>/g, '').replace(/&amp;/gi,'&').replace(/&nbsp;/gi,' ')
    .replace(/−/g,'-').replace(/\s+/g,' ').trim();
}
export function table(html: string, id: string, digest: string, n: number) {
  const text = visible(html);
  const openings = [...text.matchAll(/<table\b([^>]*)>/gi)]
    .filter(m => m[1].match(/(?:^|\s)id=["']([^"']+)["']/i)?.[1] === id);
  check(openings.length === 1, id + ' opening count');
  const matches = [...text.matchAll(/<table\b([^>]*)>([\s\S]*?)<\/table>/gi)]
    .filter(m => m[1].match(/(?:^|\s)id=["']([^"']+)["']/i)?.[1] === id);
  check(matches.length === 1, id + ' table count');
  const grid = [...matches[0][2].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r =>
    [...r[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(c => clean(c[1])));
  check(grid.length === n && grid.every(r => r.length > 0), id + ' row count');
  // Preserve the spans. A different row or column span can change which column owns a value.
  const spans = [...matches[0][2].matchAll(/<t[hd]\b([^>]*)>/gi)].map(m =>
    ['rowspan','colspan'].map(x => m[1].match(new RegExp(x + '=["\\x27]?(\\d+)', 'i'))?.[1] ?? '1').join(':'));
  guard(id, JSON.stringify({grid,spans}), digest);
  return grid;
}
export function checked(rows: LeaderboardRow[], count: number, high = 100) {
  const seen = new Set<string>();
  for (const r of rows) {
    const k = JSON.stringify([r.model,r.harness,r.setting]);
    check(!seen.has(k) && r.model.trim().length > 0, 'repeated or blank identity ' + k);
    seen.add(k);
    check(Number.isFinite(r.score) && r.score >= 0 && r.score <= high, k + ' headline');
    check(Object.values(r.metrics ?? {}).every(Number.isFinite), k + ' metric');
    if (r.models) check(r.harness && r.models.includes(r.model) && new Set(r.models).size === r.models.length, k + ' blend');
  }
  check(rows.length === count, 'accepted row count ' + rows.length);
  return rows;
}
