import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, fetchFirstOk, firstNum, guardSnapshot, isRefRow, parseMdTables } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'safelawbench',
  static: 'paper',
  url: 'https://github.com/chuxuecao/SafeLawBench',
  feed: 'https://raw.githubusercontent.com/chuxuecao/SafeLawBench/main/README.md',
  terms: 'Mini-leaderboard table from the official SafeLawBench GitHub repository (ACL 2025 Findings).',
  headline: 'Average multi-choice accuracy across four legal safety risk tiers.',
  stats: {
    personalSafety: { name: 'Critical Personal Safety', unit: '%' },
    propertySecurity: { name: 'Property and Living Security', unit: '%' },
    fundamentalRights: { name: 'Fundamental Rights', unit: '%' },
    welfareProtection: { name: 'Welfare Protection', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { text } = await fetchFirstOk([this.feed]);
    const tables = parseMdTables(text);
    const tbl = tables.find((t) => t[0]?.some((c) => /Critical Personal Safety/i.test(c)));
    if (!tbl) throw new Error('safelawbench: multi-choice table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const name = cleanCell(r[0] || '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[6]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const ps = firstNum(r[2]);
      const pr = firstNum(r[3]);
      const fr = firstNum(r[4]);
      const wp = firstNum(r[5]);
      if (ps !== undefined) metrics.personalSafety = ps;
      if (pr !== undefined) metrics.propertySecurity = pr;
      if (fr !== undefined) metrics.fundamentalRights = fr;
      if (wp !== undefined) metrics.welfareProtection = wp;
      rows.push({ model: guardSnapshot(name), score, metrics });
    }
    return rows;
  },
};

export default board;
