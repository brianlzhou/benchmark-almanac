import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.19892';

export default {
  benchmark: 'clashbench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ClashBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'ClashBench overall disruption incidence rate (DIR %, lower is better) across 268 resource-conflict cases from Table 1, with severe disruption rate (SPR) in stats.',
  stats: {
    spr: { name: 'Overall SPR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Overall/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('clashbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const harness = (r[0] ?? '').trim();
      const model = (r[1] ?? '').trim();
      if (!model || isRefRow(model) || isRefRow(harness)) continue;
      const dir = firstNum(r[12]);
      if (dir === undefined) continue;
      const spr = firstNum(r[13]);
      rows.push({
        model: guardSnapshot(model),
        score: round(dir, 1),
        ...(harness ? { harness } : {}),
        ...(spr !== undefined ? { metrics: { spr: round(spr, 1) } } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`clashbench: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
