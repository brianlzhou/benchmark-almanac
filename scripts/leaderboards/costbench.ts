import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2511.02734';

export default {
  benchmark: 'costbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CostBench (arXiv:${ARXIV}) HTML Tables 3, 4, 7, and 9, arXiv.org perpetual non-exclusive license.`,
  headline: 'CostBench Exact Match Ratio (EMR, %) on static travel-planning tasks of length 5 from Table 3, with 95% bootstrap confidence intervals from Table 9, length-8 EMR from Table 4 in parts, and cost gap, edit distance, task completion, and tool-call metrics in stats.',
  parts: {
    length8Emr: { name: 'Static Length 8 EMR', group: 'Task Length' },
  },
  stats: {
    tcr: { name: 'Task Completion Ratio', unit: '%', better: 'higher' },
    aned: { name: 'Avg Normalized Edit Distance', unit: '%', better: 'lower' },
    aed: { name: 'Avg Edit Distance', unit: 'score', better: 'lower' },
    costGap: { name: 'Cost Gap', unit: 'score', better: 'lower' },
    itur: { name: 'Invalid Tool-Use Ratio', unit: '%', better: 'lower' },
    toolCalls: { name: 'Avg Valid Tool Calls', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /length 5/i.test(x.caption));
    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /length 8/i.test(x.caption));
    const t7 = tables.find((x) => /Table 7\b/i.test(x.caption) && /average tool call counts/i.test(x.caption));
    const t9 = tables.find((x) => /Table 9\b/i.test(x.caption) && /95% Confidence Intervals/i.test(x.caption));
    if (!t3) throw new Error('costbench: Table 3 not found');

    const len8 = new Map<string, number>();
    for (const r of (t4?.rows ?? []).slice(2)) {
      const m = (r[0] ?? '').trim().toLowerCase();
      const v = firstNum(r[4]);
      if (m && v !== undefined) len8.set(m, round(v, 2));
    }
    const callsMap = new Map<string, number>();
    for (const r of (t7?.rows ?? []).slice(1)) {
      const m = (r[0] ?? '').trim().toLowerCase();
      const v = firstNum(r[1]);
      if (m && v !== undefined) callsMap.set(m, round(v, 2));
    }
    const ciMap = new Map<string, number>();
    for (const r of (t9?.rows ?? []).slice(1)) {
      const m = (r[0] ?? '').trim().toLowerCase();
      const v = firstNum(r[1]);
      if (m && v !== undefined) ciMap.set(m, v);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^Greedy Policy$/i.test(raw)) continue;
      const emr = firstNum(r[4]);
      if (emr === undefined) continue;
      const lk = raw.toLowerCase();
      const metrics: Record<string, number> = {};
      const cg = firstNum(r[1]); if (cg !== undefined) metrics.costGap = round(cg, 3);
      const aed = firstNum(r[2]); if (aed !== undefined) metrics.aed = round(aed, 3);
      const aned = firstNum(r[3]); if (aned !== undefined) metrics.aned = round(aned, 2);
      const tcr = firstNum(r[5]); if (tcr !== undefined) metrics.tcr = round(tcr, 2);
      const itur = firstNum(r[6]); if (itur !== undefined) metrics.itur = round(itur, 2);
      if (callsMap.has(lk)) metrics.toolCalls = callsMap.get(lk)!;
      if (len8.has(lk)) metrics.length8Emr = len8.get(lk)!;
      const rad = ciMap.get(lk);
      const low = rad !== undefined && rad > 0 ? round(Math.max(0, emr - rad), 2) : undefined;
      const high = rad !== undefined && rad > 0 ? round(Math.min(100, emr + rad), 2) : undefined;
      rows.push({
        model: guardSnapshot(raw),
        score: round(emr, 2),
        ...(low !== undefined && high !== undefined ? { low, high } : {}),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`costbench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
