import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'cswbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.20272',
  feed: 'https://arxiv.org/html/2610.20272',
  terms: 'Table 2 from the CSWBench paper (arXiv:2610.20272, CC BY 4.0).',
  headline: 'Extended Narrative dual-judge composite score (out of 20, scaled to percentage) across four creative writing dimensions.',
  stats: {
    focusedPct: { name: 'Focused Narrative Composite', unit: '%' },
    extWhole: { name: 'Extended Narrative Whole', unit: 'score' },
    focusedWhole: { name: 'Focused Narrative Whole', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.20272');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /CSWBench/i.test(t.caption));
    if (!tbl) throw new Error('CSWBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Models?$/i.test(name) || isRefRow(name)) continue;
      const fWhole = firstNum(r[4]);
      const fSum = firstNum(r[5]);
      const eWhole = firstNum(r[9]);
      const eSum = firstNum(r[10]);
      if (eSum === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(eSum * 5, 2),
        metrics: {
          ...(fSum !== undefined ? { focusedPct: round(fSum * 5, 2) } : {}),
          ...(eWhole !== undefined ? { extWhole: eWhole } : {}),
          ...(fWhole !== undefined ? { focusedWhole: fWhole } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
