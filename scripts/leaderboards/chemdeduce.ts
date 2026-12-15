import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.33848';

export default {
  benchmark: 'chemdeduce',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ChemDeduce (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'ChemDeduce unknown chemical identification accuracy (%) across 200 simulated laboratory tasks from Table 1.',
  stats: {
    opComp: { name: 'Operation compliance', unit: '%', better: 'higher' },
    psr: { name: 'Procedure success rate (PSR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /ChemDeduce/i.test(x.caption));
    if (!t) throw new Error('chemdeduce: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const acc = firstNum(r[1]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const oc = firstNum(r[2]); if (oc !== undefined) metrics.opComp = round(oc, 2);
      const psr = firstNum(r[3]); if (psr !== undefined) metrics.psr = round(psr, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(acc, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 6) throw new Error(`chemdeduce: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
