import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'procarena',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.06527',
  feed: 'https://arxiv.org/html/2609.06527',
  terms: 'Table 6 from the ProcArena paper (arXiv:2609.06527, CC BY 4.0).',
  headline: 'Mean PL/SQL execution accuracy averaged across PostgreSQL and Oracle dialects under Direct and Interactive modes.',
  stats: {
    pgEx: { name: 'PostgreSQL Overall EX', unit: '%' },
    oracleEx: { name: 'Oracle Overall EX', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.06527');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /Execution accuracy/i.test(t.caption));
    if (!tbl) throw new Error('ProcArena Table 6 not found');
    const rows: LeaderboardRow[] = [];
    let mode = '';
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name) continue;
      if (/^Direct$/i.test(name)) { mode = 'Direct'; continue; }
      if (/^Interactive$/i.test(name)) { mode = 'Interactive'; continue; }
      if (!mode || /^Model$/i.test(name) || isRefRow(name)) continue;
      const pgEx = firstNum(r[9]);
      const oraEx = firstNum(r[18]);
      if (pgEx === undefined || oraEx === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        setting: mode,
        score: round((pgEx + oraEx) / 2, 1),
        metrics: {
          pgEx,
          oracleEx: oraEx,
        },
      });
    }
    return rows;
  },
};

export default board;
