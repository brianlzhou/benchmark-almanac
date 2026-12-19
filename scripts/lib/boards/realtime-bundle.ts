// All version URLs serve the same bundle. The two editions even share an agent
// called Skydive. Select data by structure and binding, never by list order.
import { jsLiteral } from '../html.ts';
import { fetchText } from '../util.ts';

export const realtimePage = (edition: '1.0' | '1.5' | '2.0') => 'https://realtimeagents.org/leaderboard/?version=' + edition;

export async function realtimeBundle(page: string) {
  const html = await fetchText(page, {}, 1);
  const assets = [...html.matchAll(/<script\b[^>]*\bsrc=["'](\/assets\/index-[\w-]+\.js)["'][^>]*>/gi)];
  if (assets.length !== 1) throw new Error('Realtime-Bench expected one script bundle');
  return { html, js: await fetchText(new URL(assets[0][1], page).href, {}, 1) };
}

export function realtimeDate(date: string, first: string, retrieved: string) {
  return /^\d{4}-\d\d-\d\d$/.test(date) && date >= first && date <= retrieved &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
}

// Only the minifier's Boolean constants require normalization. Leave strings
// untouched. A list cannot continue through another variable assignment.
export function realtimeEntries<T>(js: string, edition: '1.0' | '1.5' | '2.0', retrieved: string) {
  const lists = [];
  const pattern = /([\w$]+)\s*=\s*"(\d{4}-\d\d-\d\d)"\s*,\s*([\w$]+)\s*=\s*(\[\s*\{[^;=]{1,250000}?\}\s*\])\s*,\s*[\w$]+\s*=\s*\{\s*updated\s*:\s*([\w$]+)\s*,\s*entries\s*:\s*([\w$]+)\s*\}/g;
  for (const [, dateVar, date, listVar, literal, updated, entries] of js.matchAll(pattern)) {
    const data = jsLiteral<Record<string, unknown>[]>(literal.replace(/"(?:\\.|[^"\\])*"|!([01])\b/g,
      (token, bit) => bit === undefined ? token : bit === '0' ? 'true' : 'false'), 0);
    const old = (r: Record<string, unknown>) => 'singleRun' in r || 'categories' in r || 'cohort' in r;
    const current = (r: Record<string, unknown>) => 'overall' in r || 'domains' in r || 'tasks' in r;
    const [include, exclude] = edition === '1.0' ? [old, current] : [current, old];
    if (!data.some(include)) continue;
    if (data.some(r => !include(r) || exclude(r))) throw new Error('Realtime-Bench mixed editions');
    if (dateVar !== updated || listVar !== entries || dateVar === listVar ||
        !realtimeDate(date, edition === '1.0' ? '2026-12-16' : '2026-12-17', retrieved)) {
      throw new Error('Realtime-Bench ' + edition + ' single-run date or binding changed');
    }
    lists.push({ date, data: data as T[] });
  }
  if (lists.length !== 1) throw new Error('Realtime-Bench ' + edition + ' expected one single-run table');
  return lists[0];
}
