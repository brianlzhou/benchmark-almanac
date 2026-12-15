import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'arb-advanced-reasoning',
  static: 'paper',
  url: 'https://arxiv.org/abs/2307.13692',
  feed: 'https://arxiv.org/html/2307.13692',
  terms: 'Table 2 from the ARB paper (arXiv:2307.13692, CC BY 4.0).',
  headline: 'Mean manually parsed accuracy across Math Symbolic and Physics Symbolic problems in ARB.',
  stats: {
    mathSymbolic: { name: 'Math Symbolic', unit: '%' },
    physicsSymbolic: { name: 'Physics Symbolic', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2307.13692');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /symbolic/i.test(t.caption));
    if (!tbl) throw new Error('ARB Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /math symbolic/i.test(name) || isRefRow(name)) continue;
      const m = firstNum(r[1]);
      const p = firstNum(r[2]);
      if (m === undefined || p === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((m + p) / 2, 2),
        metrics: { mathSymbolic: m, physicsSymbolic: p },
      });
    }
    return rows;
  },
};

export default board;
