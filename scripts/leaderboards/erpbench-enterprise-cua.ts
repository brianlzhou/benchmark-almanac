import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'erpbench-enterprise-cua',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.17885',
  feed: 'https://arxiv.org/html/2609.17885',
  terms: 'Table 2 from the ERPBench paper (arXiv:2609.17885, CC BY 4.0).',
  headline: 'Mean task success rate averaged across Tiers T1, T2, and T3 in the live enterprise resource planning CUA environment.',
  stats: {
    t1Success: { name: 'Tier 1 Success Rate', unit: '%' },
    t2Success: { name: 'Tier 2 Success Rate', unit: '%' },
    t3Success: { name: 'Tier 3 Success Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.17885');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /ERPBench Benchmark results/i.test(t.caption));
    if (!tbl) throw new Error('ERPBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$|^Human/i.test(name) || isRefRow(name)) continue;
      const t1 = firstNum(r[1]);
      const t2 = firstNum(r[5]);
      const t3 = firstNum(r[9]);
      if (t1 === undefined || t2 === undefined || t3 === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((t1 + t2 + t3) / 3, 1),
        metrics: {
          t1Success: t1,
          t2Success: t2,
          t3Success: t3,
        },
      });
    }
    return rows;
  },
};

export default board;
