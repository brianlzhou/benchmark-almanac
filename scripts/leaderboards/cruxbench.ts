import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.35879';

export default {
  benchmark: 'cruxbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CruxBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'CruxBench KL-divergence Value of Information (VOI_KL in bits, higher is better) across 293 forecasting problems from Table 1.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /VOI/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('cruxbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const voi = firstNum(r[1]);
      if (voi === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(voi, 3) });
    }
    if (rows.length < 6) throw new Error(`cruxbench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
