import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const DR_COLS = [2, 6, 10, 14, 18, 22];
const TCR_COLS = [3, 7, 11, 15, 19, 23];

function meanOf(r: string[], cols: number[]): number | undefined {
  const vals = cols.map((c) => firstNum(r[c])).filter((v): v is number => v !== undefined);
  if (vals.length === 0) return undefined;
  return round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
}

const board: Leaderboard = {
  benchmark: 'memjoin-privacy',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.24359',
  feed: 'https://arxiv.org/html/2610.24359',
  terms: 'Table 2 from the MemJoin-Privacy paper (arXiv:2610.24359, CC BY 4.0).',
  headline: 'Mean sensitive-fact disclosure rate (DR) averaged across six memory frameworks under retrieved-memory serving (lower is better).',
  stats: {
    allMemDr: { name: 'All-Memory Mean DR', unit: '%', better: 'lower' },
    meanTcr: { name: 'Mean Task Completion Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.24359');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Disclosure and task utility/i.test(t.caption));
    if (!tbl) throw new Error('MemJoin-Privacy Table 2 not found');
    let section: 'retrieved' | 'all' | '' = '';
    let curModel = '';
    const retMap = new Map<string, { model: string; setting?: string; dr: number; tcr?: number }>();
    const allMap = new Map<string, number>();
    for (const r of tbl.rows) {
      const c0 = r[0]?.trim() ?? '';
      const c1 = r[1]?.trim() ?? '';
      if (/^Retrieved\s+memory/i.test(c0)) { section = 'retrieved'; curModel = ''; continue; }
      if (/^All\s+memory/i.test(c0)) { section = 'all'; curModel = ''; continue; }
      if (!section || /^Model$/i.test(c0) || (!c0 && !/^(Off|On|N\/A)$/i.test(c1))) continue;
      if (c0) curModel = c0;
      if (!curModel || isRefRow(curModel)) continue;
      const dr = meanOf(r, DR_COLS);
      const tcr = meanOf(r, TCR_COLS);
      if (dr === undefined) continue;
      const setting = /^(Off|On)$/i.test(c1) ? 'Thinking ' + c1 : undefined;
      const key = curModel + '|' + (setting ?? '');
      if (section === 'retrieved') {
        retMap.set(key, { model: curModel, setting, dr, tcr });
      } else {
        allMap.set(key, dr);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [key, item] of retMap) {
      const allDr = allMap.get(key);
      rows.push({
        model: guardSnapshot(item.model),
        ...(item.setting ? { setting: item.setting } : {}),
        score: item.dr,
        metrics: {
          ...(allDr !== undefined ? { allMemDr: allDr } : {}),
          ...(item.tcr !== undefined ? { meanTcr: item.tcr } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
