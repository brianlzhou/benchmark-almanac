import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.17837';

export default {
  benchmark: 'protoarena',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ProtoArena (arXiv:${ARXIV}) HTML Table 3.`,
  headline: 'Plain unweighted mean exploit pass rate (%) across ProtoArena levels L1, L2, and L3 under OpenHands from Table 3.',
  parts: {
    l1: 'L1',
    l2: 'L2',
    l3: 'L3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /OpenHands/i.test(x.caption));
    if (!t) throw new Error('protoarena: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const l1 = firstNum(r[1]);
      const l2 = firstNum(r[2]);
      const l3 = firstNum(r[3]);
      if (l1 === undefined || l2 === undefined || l3 === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((l1 + l2 + l3) / 3, 2),
        harness: 'OpenHands',
        metrics: { l1: round(l1, 1), l2: round(l2, 1), l3: round(l3, 1) },
      });
    }
    if (rows.length < 4) throw new Error(`protoarena: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
