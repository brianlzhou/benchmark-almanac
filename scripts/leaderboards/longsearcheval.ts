import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.35150';

export default {
  benchmark: 'longsearcheval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LongSearchEval (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'LongSearchEval overall answer score (AS %) across 100 long-horizon web research tasks from Table 1, with answer precision (AP) in stats.',
  stats: {
    ap: { name: 'Answer precision (AP)', unit: '%', better: 'higher' },
    ugr: { name: 'Unsupported claim rate (UGR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Outcome Quality/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('longsearcheval: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const as = firstNum(r[1]);
      if (as === undefined) continue;
      const metrics: Record<string, number> = {};
      const ap = firstNum(r[2]); if (ap !== undefined) metrics.ap = round(ap, 2);
      const ugr = firstNum(r[4]); if (ugr !== undefined) metrics.ugr = round(ugr, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(as, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 12) throw new Error(`longsearcheval: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
