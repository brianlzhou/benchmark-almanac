import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.28381';

export default {
  benchmark: 'capsafe',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CAPSafe (arXiv:${ARXIV}) HTML Table 3.`,
  headline: 'CAPSafe action-level embodied household safety classification accuracy (%) from Table 3, with safe and unsafe recall in stats.',
  stats: {
    rSafe: { name: 'Safe recall', unit: '%', better: 'higher' },
    rUnsafe: { name: 'Unsafe recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /R safe/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('capsafe: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const acc = firstNum(r[1]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const rs = firstNum(r[2]); if (rs !== undefined) metrics.rSafe = round(rs, 2);
      const ru = firstNum(r[3]); if (ru !== undefined) metrics.rUnsafe = round(ru, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(acc, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 7) throw new Error(`capsafe: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
