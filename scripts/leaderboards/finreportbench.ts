import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.04374';

function meanSlice(r: string[], start: number, end: number): number | undefined {
  const vals: number[] = [];
  for (let i = start; i < end; i++) {
    const v = firstNum(r[i] ?? '');
    if (v !== undefined) vals.push(v);
  }
  return vals.length === end - start ? round2(vals.reduce((a, b) => a + b, 0) / vals.length) : undefined;
}

const leaderboard: Leaderboard = {
  benchmark: 'finreportbench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Overall All-pass score (%) across 35 rubric items on 244 bilingual financial research report tasks (Table 1)',
  terms: `Scores parsed from Table 1 of the FinReportBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    deliverability: { name: 'G0 Deliverability', note: 'Mean item pass rate across four deliverability checks (%)' },
    identity: { name: 'G1 Identity', note: 'Mean item pass rate across four report identity checks (%)' },
    completeness: { name: 'G2 Completeness', note: 'Mean item pass rate across 27 institutional completeness checks (%)' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+1\b/i.test(tbl.caption) && tbl.rows.some((r) => /Deliverability/i.test(r.join(' '))));
    if (!t) throw new Error('finreportbench: Table 1 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 37) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^system$/i.test(raw)) continue;
      const overall = firstNum(r[36] ?? '');
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      const g0 = meanSlice(r, 1, 5);
      const g1 = meanSlice(r, 5, 9);
      const g2 = meanSlice(r, 9, 36);
      if (g0 !== undefined) metrics.deliverability = g0;
      if (g1 !== undefined) metrics.identity = g1;
      if (g2 !== undefined) metrics.completeness = g2;

      out.push({
        model: raw,
        score: round2(overall),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
