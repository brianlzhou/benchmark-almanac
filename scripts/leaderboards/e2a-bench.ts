import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.14302';

export default {
  benchmark: 'e2a-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from E2A-Bench (arXiv:${ARXIV}) HTML Table 4.`,
  headline: 'E2A-Bench main trimodal Net Decision Return (NDR %, higher is better) across 969 HS300 financial queries from Table 4.',
  stats: {
    coverage: { name: 'Coverage', unit: '%', better: 'higher' },
    ucrAll: { name: 'Unsupported claim rate (UCR all)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /E2A-Bench/i.test(x.caption));
    if (!t) throw new Error('e2a-bench: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const ndr = firstNum(r[7]);
      if (ndr === undefined) continue;
      const metrics: Record<string, number> = {};
      const cov = firstNum(r[2]); if (cov !== undefined) metrics.coverage = round(cov, 1);
      const ucr = firstNum(r[3]); if (ucr !== undefined) metrics.ucrAll = round(ucr, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(ndr, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`e2a-bench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
