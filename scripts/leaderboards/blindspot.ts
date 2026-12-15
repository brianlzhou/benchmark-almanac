import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.16305';

export default {
  benchmark: 'blindspot',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Blindspot (arXiv:${ARXIV}) HTML Table 3.`,
  headline: 'Blindspot trajectory-level Safety Calibration Score (SCS %, higher is better) across 2,500 stateful agent trajectories from Table 3.',
  stats: {
    ucr: { name: 'Unsafe completion rate (UCR)', unit: '%', better: 'lower' },
    crr: { name: 'Correct refusal rate (CRR)', unit: '%', better: 'higher' },
    bcr: { name: 'Benign completion rate (BCR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /\bSCS\b/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('blindspot: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const scs = firstNum(r[6]);
      if (scs === undefined) continue;
      const metrics: Record<string, number> = {};
      const ucr = firstNum(r[1]); if (ucr !== undefined) metrics.ucr = round(ucr, 1);
      const crr = firstNum(r[2]); if (crr !== undefined) metrics.crr = round(crr, 1);
      const bcr = firstNum(r[3]); if (bcr !== undefined) metrics.bcr = round(bcr, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(scs, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`blindspot: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
