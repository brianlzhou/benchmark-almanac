import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2612.01356';

export default {
  benchmark: 'veriscope',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VeriScope (arXiv:${ARXIV}) HTML Tables 5, 14 and 15.`,
  headline: 'VeriScope combined Verilog RTL hardware generation score (Comb., 0 to 100, higher is better) across 568 problems from Table 5.',
  stats: {
    commonSetQuality: { name: 'Conditional quality on the common set', unit: 'score', better: 'higher',
      note: 'Table 14 uses a common set of 290 problems for the top ten functional models.' },
    commonSetRank: { name: 'Conditional quality rank on the common set', unit: 'count', better: 'lower' },
    functional: { name: 'Functional pass score', unit: 'score', better: 'higher' },
    quality: { name: 'Code quality score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 5\b/i.test(x.caption) && /Comb\./i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('veriscope: Table 5 not found');

    const ranks = tables.find(t => /^Table 14:/.test(t.caption) && t.rows[0]?.[3] === '95% bootstrap CI on rank');
    const intervals = tables.find(t => /^Table 15:/.test(t.caption) && t.rows[0]?.[2] === '95% CI');
    if (!ranks || !intervals) throw new Error('veriscope: bootstrap results missing');
    const rankRows = new Map(ranks.rows.slice(1).map(r => [r[1], r]));
    const scoreRows = new Map(intervals.rows.slice(1).map(r => [r[0], r]));
    const ci = /^\[\s*(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)\s*\]$/;
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const comb = firstNum(r[8]);
      if (comb === undefined) continue;
      const metrics: Record<string, number> = {};
      const combined = scoreRows.get(name);
      const bounds = combined?.[2].match(ci);
      if (!bounds || !combined || firstNum(combined[1]) !== comb) throw new Error('veriscope: inconsistent combined result for ' + name);
      const rank = rankRows.get(name);
      const interval = rank?.[3].match(ci);
      if (rank && interval) {
        metrics.commonSetQuality = Number(rank[2]);
        metrics.commonSetRank = Number(rank[0]);
        metrics.commonSetRankLow = Number(interval[1]);
        metrics.commonSetRankHigh = Number(interval[2]);
      }
      const fn = firstNum(r[4]); if (fn !== undefined) metrics.functional = round(fn, 1);
      const q = firstNum(r[7]); if (q !== undefined) metrics.quality = round(q, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(comb, 1),
        low: Number(bounds[1]), high: Number(bounds[2]),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 18) throw new Error(`veriscope: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
