import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.27645';

export default {
  benchmark: 'cua-recovery',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CUA-Recovery (arXiv:${ARXIV}) HTML Tables 1 and 11.`,
  headline: 'CUA-Recovery average unaided failure recovery rate (Avg. RR %) across six takeover depths on OS-RecoveryEval from Table 1.',
  stats: {
    latencySteps: { name: 'Error awareness latency', unit: 'count', better: 'lower', note: 'Table 1 reports latency in steps.' },
    takeoverStates: { name: 'Takeover states', unit: 'count' },
    failures: { name: 'Failures', unit: 'count' },
    ear: { name: 'Error awareness rate (EAR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    // Table 11 explicitly identifies these three agents. API availability says nothing about closed weights.
    const caption = tables.find((x) => /^Table 11\b/.test(x.caption) && x.caption.includes('Judge bias'))?.caption;
    const openNames = new Set(caption?.match(/Open-source: (.+)\.$/)?.[1]?.split(/, (?:and )?/) ?? []);
    const t = tables.find((x) => /Table 1\b/i.test(x.caption) && /OS-RecoveryEval/i.test(x.caption));
    if (!t) throw new Error('cua-recovery: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const avg = firstNum(r[11]);
      if (avg === undefined) continue;
      const ear = firstNum(r[3]);
      const metrics: Record<string, number> = {};
      if (ear !== undefined) metrics.ear = round(ear, 2);
      for (const [key, col] of [['failures', 1], ['takeoverStates', 2], ['latencySteps', 4]] as const) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[key] = v;
      }
      rows.push({
        model: guardSnapshot(name),
        score: round(avg, 2),
        ...(openNames.has(name) ? { open: true } : {}),
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`cua-recovery: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
