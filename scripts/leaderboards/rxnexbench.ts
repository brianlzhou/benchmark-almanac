import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.32221';

export default {
  benchmark: 'rxnexbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RxnExBench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: 'RxnExBench full-dataset Criterion 1 chemical reaction extraction F1 (%) across all 266 figures from Table 3, with C2 and C3 F1 in stats.',
  stats: {
    c2: { name: 'All Levels C2 F1', unit: '%', better: 'higher' },
    c3: { name: 'All Levels C3 F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /RxnExBench/i.test(x.caption));
    if (!t) throw new Error('rxnexbench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const c1 = firstNum(r[1]);
      if (c1 === undefined) continue;
      const metrics: Record<string, number> = {};
      const c2 = firstNum(r[2]); if (c2 !== undefined) metrics.c2 = round(c2, 2);
      const c3 = firstNum(r[3]); if (c3 !== undefined) metrics.c3 = round(c3, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(c1, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 7) throw new Error(`rxnexbench: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
