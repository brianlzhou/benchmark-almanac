import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'mirb-math-retrieval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.15585',
  feed: 'https://arxiv.org/html/2505.15585',
  terms: 'Table 9 from the MIRB mathematical retrieval paper (arXiv:2505.15585, CC BY 4.0).',
  headline: 'Average nDCG@10 across all 12 mathematical retrieval datasets in MIRB.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2505.15585');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+9\b/i.test(t.caption) && /MIRB/i.test(t.caption));
    if (!tbl) throw new Error('MIRB Table 9 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /sparse model|bm25|open-source|proprietary/i.test(name) || isRefRow(name)) continue;
      const avg = firstNum(r[r.length - 1]);
      if (avg === undefined || r.length < 10) continue;
      rows.push({
        model: guardSnapshot(name),
        score: avg,
      });
    }
    return rows;
  },
};

export default board;
