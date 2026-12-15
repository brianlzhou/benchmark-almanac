import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'nova-pro': 'Amazon Nova Pro',
};

const board: Leaderboard = {
  benchmark: 'intentdelta',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.33806',
  feed: 'https://arxiv.org/html/2610.33806',
  terms: 'Table 3 from the IntentDelta paper (arXiv:2610.33806, CC BY 4.0).',
  headline: 'Mean Hard Success rate across TravelPlanner and WebShop dynamic user-intent shifts.',
  stats: {
    tpHard: { name: 'TravelPlanner Hard Success', unit: '%' },
    wsHard: { name: 'WebShop Hard Success', unit: '%' },
    tpAction: { name: 'TravelPlanner Action Score', unit: '%' },
    wsAction: { name: 'WebShop Action Score', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.33806');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /TravelPlanner and WebShop/i.test(t.caption));
    if (!tbl) throw new Error('IntentDelta Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const tpHard = firstNum(r[3]);
      const tpAction = firstNum(r[4]);
      const wsHard = firstNum(r[7]);
      const wsAction = firstNum(r[8]);
      if (tpHard === undefined || wsHard === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: round((tpHard + wsHard) / 2, 1),
        metrics: {
          tpHard,
          wsHard,
          ...(tpAction !== undefined ? { tpAction } : {}),
          ...(wsAction !== undefined ? { wsAction } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
