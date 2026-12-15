import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'cpi-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.14546',
  feed: 'https://arxiv.org/html/2608.14546',
  terms: 'Table 1 from the CPI-Bench paper (arXiv:2608.14546, CC BY 4.0).',
  headline: 'Overall CPI-Bench editing score across CPI-General, CPI-Practical, and CPI-Intelligent on the English split, scaled from the 5-point rubric to percentages.',
  parts: {
    general: 'CPI-General',
    practical: 'CPI-Practical',
    intelligent: 'CPI-Intelligent',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.14546');
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) => /Table\s+1\b/i.test(t.caption) && t.rows.some((r) => /CPI-Overall/i.test(r.join(' '))),
    );
    if (!tbl) throw new Error('CPI-Bench Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || /\[0pt\]/i.test(raw) || /^Variance$/i.test(raw) || isRefRow(raw)) continue;
      const gen = firstNum(r[5]);
      const prac = firstNum(r[6]);
      const intel = firstNum(r[7]);
      const overall = firstNum(r[8]);
      if (overall === undefined) continue;
      const params = firstNum(r[1]);
      rows.push({
        model: guardSnapshot(raw),
        score: round(overall * 20, 2),
        ...(params !== undefined ? { params } : {}),
        metrics: {
          ...(gen !== undefined ? { general: round(gen * 20, 2) } : {}),
          ...(prac !== undefined ? { practical: round(prac * 20, 2) } : {}),
          ...(intel !== undefined ? { intelligent: round(intel * 20, 2) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
