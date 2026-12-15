import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.25924';

export default {
  benchmark: 'utilitybench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from UtilityBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'UtilityBench UtilityAUC (%) across 15,000 cost-calibrated selective answering questions from Table 1 (reported 0 to 1 values scaled to percent).',
  stats: {
    ansAcc: { name: 'Answer accuracy', unit: '%', better: 'higher' },
    refAcc: { name: 'Refusal accuracy', unit: '%', better: 'higher' },
    answerRate: { name: 'Answer rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /UtilityAUC/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('utilitybench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const fam = (r[0] ?? '').trim();
      const mod = (r[1] ?? '').trim();
      if (!mod || isRefRow(mod)) continue;
      let name = mod;
      if (fam && !new RegExp(`^${fam}\\b`, 'i').test(mod)) {
        name = /^GPT$/i.test(fam) ? `GPT-${mod}` : `${fam} ${mod}`;
      }
      const raw = firstNum(r[2]);
      if (raw === undefined) continue;
      const metrics: Record<string, number> = {};
      const aa = firstNum(r[3]); if (aa !== undefined) metrics.ansAcc = round(aa, 2);
      const ra = firstNum(r[4]); if (ra !== undefined) metrics.refAcc = round(ra, 2);
      const ar = firstNum(r[5]); if (ar !== undefined) metrics.answerRate = round(ar, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(raw <= 1 ? raw * 100 : raw, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`utilitybench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
