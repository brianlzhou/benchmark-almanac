import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'editjudge-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.12524',
  feed: 'https://arxiv.org/html/2611.12524',
  terms: 'Table 5 from the EditJudge-Bench paper (arXiv:2611.12524, CC BY 4.0).',
  headline: 'Overall zero-shot AUROC (%) on image-editing verification using VIE-score across image placement settings.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.12524');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+5\b/i.test(t.caption) && /image placement/i.test(t.caption));
    if (!tbl) throw new Error('EditJudge-Bench Table 5 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      const placement = r[1]?.trim() ?? '';
      if (!name || !/before text|after text/i.test(placement) || isRefRow(name)) continue;
      const ov = firstNum(r[r.length - 1]);
      if (ov === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        setting: placement,
        score: ov,
      });
    }
    return rows;
  },
};

export default board;
