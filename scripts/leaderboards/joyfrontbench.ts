import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.14952';

export default {
  benchmark: 'joyfrontbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from JoyFrontBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'JoyFrontBench Application Success Rate (ASR %) on the 70-problem test set under OpenHands from Table 1, with ATS, CTPR, and OpenCode ASR in stats.',
  stats: {
    ats: { name: 'Atomic task score (ATS)', unit: '%', better: 'higher' },
    ctpr: { name: 'Criteria pass rate (CTPR)', unit: '%', better: 'higher' },
    ocAsr: { name: 'OpenCode ASR', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /CTPR/i.test((x.rows[1] ?? []).join(' ')));
    if (!t) throw new Error('joyfrontbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').replace(/\s*\([A-Z][a-z]+\.?\s+\d{4}\)\s*$/i, '').trim();
      if (!name || isRefRow(name)) continue;
      const asr = firstNum(r[3]);
      if (asr === undefined) continue;
      const metrics: Record<string, number> = {};
      const ats = firstNum(r[1]); if (ats !== undefined) metrics.ats = round(ats, 2);
      const ctpr = firstNum(r[2]); if (ctpr !== undefined) metrics.ctpr = round(ctpr, 2);
      const oc = firstNum(r[4]); if (oc !== undefined) metrics.ocAsr = round(oc, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(asr, 2),
        harness: 'OpenHands',
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`joyfrontbench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
