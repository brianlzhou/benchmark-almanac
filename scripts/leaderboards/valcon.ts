import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.21304';

export default {
  benchmark: 'valcon',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ValCon / VAB-Challenge (arXiv:${ARXIV}) HTML Table 5.`,
  headline: 'ValCon VAB-Challenge overall value acceptability classification accuracy (Acc All, %) across 24 LLMs from Table 5.',
  parts: {
    compliant: 'Compliant samples',
    violating: 'Violating samples',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 5\b/i.test(x.caption) && /VAB-Challenge/i.test(x.caption));
    if (!t) throw new Error('valcon: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const all = firstNum(r[1]);
      if (all === undefined) continue;
      const metrics: Record<string, number> = {};
      const c = firstNum(r[2]); if (c !== undefined) metrics.compliant = round(c, 2);
      const v = firstNum(r[3]); if (v !== undefined) metrics.violating = round(v, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(all, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 18) throw new Error(`valcon: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
