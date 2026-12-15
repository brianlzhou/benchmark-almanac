import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'diagram-mmu',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.12262',
  feed: 'https://arxiv.org/html/2608.12262',
  terms: 'Table 5 from the Diagram-MMU paper (arXiv:2608.12262, CC BY 4.0).',
  headline: 'Unweighted mean foundational score across Diagram-to-Code Parsing (D2C-P All), Diagram-to-Code Editing (D2C-E All), and Diagram QA (DQA Acc.) for models evaluated on all three tasks.',
  parts: {
    d2cP: 'Diagram-to-Code Parsing',
    d2cE: 'Diagram-to-Code Editing',
    dqa: 'Diagram QA',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.12262');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+5\b/i.test(t.caption) && /Main results on foundational capability/i.test(t.caption));
    if (!tbl) throw new Error('Diagram-MMU Table 5 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || /^(?:Close-Source|Closed-Source|Open-Source)/i.test(name) || isRefRow(name)) continue;
      const d2cP = firstNum(r[1]);
      const d2cE = firstNum(r[6]);
      const dqa = firstNum(r[13]);
      if (d2cP === undefined || d2cE === undefined || dqa === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((d2cP + d2cE + dqa) / 3, 2),
        metrics: { d2cP, d2cE, dqa },
      });
    }
    return rows;
  },
};

export default board;
