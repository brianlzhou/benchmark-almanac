import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.20690';

export default {
  benchmark: 'impactbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ImpactBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'Plain unweighted mean of overall pooled Positive and Negative wellbeing pass rates (%) from Table 1.',
  parts: {
    positive: 'Overall positive pass rate',
    negative: 'Overall negative pass rate',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Psychological/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('impactbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const pos = firstNum(r[1]);
      const neg = firstNum(r[2]);
      if (pos === undefined || neg === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((pos + neg) / 2, 2),
        metrics: { positive: round(pos, 1), negative: round(neg, 1) },
      });
    }
    if (rows.length < 8) throw new Error(`impactbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
