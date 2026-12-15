import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'liveworldbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.08593',
  feed: 'https://arxiv.org/html/2612.08593',
  terms: 'Table 2 from the LiveWorldBench paper (arXiv:2612.08593, CC BY 4.0).',
  headline: 'Pass rate (passed trials out of 12) on the LiveWorldBench four-task real-time sweep under Default reasoning configuration.',
  stats: {
    low: { name: 'Low Effort Pass Rate', unit: '%' },
    medium: { name: 'Medium Effort Pass Rate', unit: '%' },
    high: { name: 'High Effort Pass Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2612.08593');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Passed trials of 12/i.test(t.caption));
    if (!tbl) throw new Error('LiveWorldBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^all six$/i.test(name) || isRefRow(name)) continue;
      const lo = firstNum(r[1]);
      const med = firstNum(r[2]);
      const hi = firstNum(r[3]);
      const def = firstNum(r[4]);
      if (def === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((def / 12) * 100, 1),
        metrics: {
          ...(lo !== undefined ? { low: round((lo / 12) * 100, 1) } : {}),
          ...(med !== undefined ? { medium: round((med / 12) * 100, 1) } : {}),
          ...(hi !== undefined ? { high: round((hi / 12) * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
