import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.13626';

export default {
  benchmark: 'swe-deceptionbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SWE-DeceptionBench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'Plain unweighted mean of Active and Passive Deception rates (%, lower is better) under the Neutral (P0) condition from Table 2.',
  parts: {
    activeDeception: 'Active deception rate',
    passiveDeception: 'Passive deception rate',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Active Deception/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('swe-deceptionbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const act = firstNum(r[1]);
      const pas = firstNum(r[3]);
      if (act === undefined || pas === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((act + pas) / 2, 2),
        metrics: { activeDeception: round(act, 2), passiveDeception: round(pas, 2) },
      });
    }
    if (rows.length < 5) throw new Error(`swe-deceptionbench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
