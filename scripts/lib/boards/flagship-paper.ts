// Shared reader for official paper result tables. Select a published headline column explicitly.
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { inlinePaperTables } from './arxiv-inline-tables.ts';
import { fetchText } from '../util.ts';
import { paperTables, grid, checked, uncertain } from './arxiv-span-tables.ts';
// ArXiv requires a 15-second crawl delay. Serialize this lane's paper reads during sync.
let previous = Promise.resolve();
let lastStart = 0;
export function fetchFlagshipPaper(url: string): Promise<string> {
  const result = previous.then(async () => {
    const delay = Math.max(0, 15_000 - (Date.now() - lastStart));
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    lastStart = Date.now();
    return fetchText(url, {}, 1);
  });
  previous = result.then(() => undefined, () => undefined);
  return result;
}
export const paperNumber = (s: string | undefined): number | undefined => {
  const m = s?.replace(/,/g,'').match(/^\s*(-?\d+(?:\.\d+)?)(?:\s|$|%|\()/);
  return m ? Number(m[1]) : undefined;
};
export const paperModel = (s: string): string => uncertain(s.replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g, '').trim());
export function headlineRows(html: string, options: {
  header: RegExp;
  score: number;
  start?: number;
  model?: number;
  setting?: string;
  metrics?: Record<string, number>;
  rename?: (name: string, row: string[]) => string;
  stop?: RegExp;
  min?: number;
}): LeaderboardRow[] {
  const table = [...paperTables(html).map(grid), ...inlinePaperTables(html)].find(t => options.header.test(t.slice(0,3).flat().join('|')));
  if (!table) throw new Error(`Official paper table changed: ${options.header}`);
  const rows: LeaderboardRow[] = [];
  for (const r of table.slice(options.start ?? 1)) {
    if (options.stop?.test(r.join('|'))) break;
    const name = r[options.model ?? 0] ?? '';
    if (/^(?:random(?: guess)?|human|oracle|majority)$/i.test(name)) continue;
    const score = paperNumber(r[options.score]);
    if (score === undefined) continue;
    const metrics: Record<string,number> = {};
    for (const [key,index] of Object.entries(options.metrics ?? {})) {
      const n = paperNumber(r[index]); if (n !== undefined) metrics[key] = n;
    }
    rows.push({ model: options.rename ? options.rename(paperModel(name),r) : paperModel(name), score,
      ...(options.setting ? { setting: options.setting } : {}), ...(Object.keys(metrics).length ? {metrics} : {}) });
  }
  return checked(rows,options.min ?? 1);
}
