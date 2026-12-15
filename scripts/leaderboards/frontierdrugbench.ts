import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2612.06918';

export default {
  benchmark: 'frontierdrugbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FrontierDrugBench (arXiv:${ARXIV}) HTML Table 4.`,
  headline: 'FrontierDrugBench retrospective evaluation binary accuracy (%) across three runs from Table 4 (reported proportions scaled to percent).',
  stats: {
    relWis: { name: 'Relative WIS', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /Binary accuracy/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('frontierdrugbench: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const acc = firstNum(r[1]);
      if (acc === undefined) continue;
      const wis = firstNum(r[2]);
      rows.push({
        model: guardSnapshot(name),
        score: round(acc <= 1 ? acc * 100 : acc, 1),
        ...(wis !== undefined ? { metrics: { relWis: round(wis, 3) } } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`frontierdrugbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
