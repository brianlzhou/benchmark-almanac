// DVQA bar-chart visual question answering accuracy (%) from Kafle et al. (2018, arXiv:1801.08163 Table 2).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://arxiv.org/html/1801.08163';

const board: Leaderboard = {
  benchmark: 'dvqa',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: PAPER_TERMS,
  notModels: /\bOracle\b|^YES$/i,
  parts: {
    famStructure: { name: 'Familiar structure', group: 'Test-Familiar' },
    famData: { name: 'Familiar data', group: 'Test-Familiar' },
    famReasoning: { name: 'Familiar reasoning', group: 'Test-Familiar' },
    novOverall: { name: 'Novel overall', group: 'Test-Novel' },
    novStructure: { name: 'Novel structure', group: 'Test-Novel' },
    novData: { name: 'Novel data', group: 'Test-Novel' },
    novReasoning: { name: 'Novel reasoning', group: 'Test-Novel' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = flatPaperTables(await paperHtml(URL)).map(grid);
    const t = tables.find((tbl) => tbl[0]?.includes('Test-Familiar') && tbl[1]?.includes('Structure'));
    if (!t) throw new Error('DVQA Table 2 missing');
    const out: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] || '').replace(/\\pm/g, '+/-').replace(/\s+/g, ' ').trim();
      const nums = r.slice(1, 9).map((c) => Number(c));
      if (!model || !nums.every(Number.isFinite)) continue;
      out.push({
        model,
        score: nums[3],
        metrics: {
          famStructure: nums[0],
          famData: nums[1],
          famReasoning: nums[2],
          novStructure: nums[4],
          novData: nums[5],
          novReasoning: nums[6],
          novOverall: nums[7],
        },
      });
    }
    return checked(out, 5);
  },
};

export default board;
