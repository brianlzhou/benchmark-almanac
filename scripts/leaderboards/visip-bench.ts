import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.21902';

export default {
  benchmark: 'visip-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ViSiP-Bench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'ViSiP-Bench filtered visual question answering accuracy (Acc %, higher is better) from Table 2, with prior-adherence rate (PAR) in stats.',
  stats: {
    par: { name: 'Prior-adherence rate (PAR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /ViSiP-Bench/i.test(x.caption));
    if (!t) throw new Error('visip-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const acc = firstNum(r[2]);
      if (acc === undefined) continue;
      const par = firstNum(r[1]);
      rows.push({
        model: guardSnapshot(name),
        score: round(acc, 2),
        ...(par !== undefined ? { metrics: { par: round(par, 2) } } : {}),
      });
    }
    if (rows.length < 18) throw new Error(`visip-bench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
