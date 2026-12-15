import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'infoorgbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.10600',
  feed: 'https://arxiv.org/html/2611.10600',
  terms: 'Table 3 from the InfoOrgBench paper (arXiv:2611.10600, CC BY 4.0).',
  harnesses: 'system',
  headline: 'Average Structure Score (0 to 100) across 150 folder-hierarchy organization tasks in Recap, Thread, and Design families.',
  stats: {
    avgTriplet: { name: 'Average Triplet F1', unit: '%' },
    recapScore: { name: 'Recap Structure Score', unit: '%' },
    threadScore: { name: 'Thread Structure Score', unit: '%' },
    designScore: { name: 'Design Structure Score', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.10600');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /45 systems on the 150 tasks/i.test(t.caption));
    if (!tbl) throw new Error('InfoOrgBench Table 3 not found');
    const rows: LeaderboardRow[] = [];
    let lastModel = '';
    for (const r of tbl.rows) {
      const mCell = r[0]?.trim() ?? '';
      const harness = r[1]?.trim() ?? '';
      if (!harness || /^harness$/i.test(harness)) continue;
      if (mCell && !isRefRow(mCell)) lastModel = mCell;
      if (!lastModel) continue;
      const avgScore = firstNum(r[13]);
      if (avgScore === undefined) continue;
      rows.push({
        model: guardSnapshot(lastModel),
        harness,
        score: avgScore,
        metrics: {
          ...(firstNum(r[11]) !== undefined ? { avgTriplet: firstNum(r[11])! } : {}),
          ...(firstNum(r[4]) !== undefined ? { recapScore: firstNum(r[4])! } : {}),
          ...(firstNum(r[7]) !== undefined ? { threadScore: firstNum(r[7])! } : {}),
          ...(firstNum(r[10]) !== undefined ? { designScore: firstNum(r[10])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
