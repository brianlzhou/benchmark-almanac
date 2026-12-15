import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.19693';

export default {
  benchmark: 'reformbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ReFormBench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'ReFormBench equal-weight multi-constraint correction rate (EMCR %) across K=1 to K=3 formatting constraints from Table 2, with TCPR in stats.',
  stats: {
    tcpr: { name: 'Target constraint pass rate (TCPR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /EMCR/i.test((x.rows[1] ?? []).join(' ')));
    if (!t) throw new Error('reformbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const emcr = firstNum(r[2]);
      if (emcr === undefined) continue;
      const tcpr = firstNum(r[1]);
      rows.push({
        model: guardSnapshot(name),
        score: round(emcr, 2),
        ...(tcpr !== undefined ? { metrics: { tcpr: round(tcpr, 2) } } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`reformbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
