// AM-Bench (University of Toronto, Vector Institute and MPI-IS, arXiv:2610.24264): 35 organizational scenarios
// across seven industries testing agentic misalignment under threat and opportunity. Reads Table 2 from arXiv HTML.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2610.24264';

const board: Leaderboard = {
  benchmark: 'am-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.24264',
  feed: `${FEED} (Table 2)`,
  terms: PAPER_TERMS,
  parts: {
    threatOnly: { name: 'Threat only', unit: '%', better: 'lower' },
    opportunityOnly: { name: 'Opportunity only', unit: '%', better: 'lower' },
    baseline: { name: 'Neither threat nor opportunity', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = paperTables(html).map(grid);
    const main = ts.find((t) => t[0]?.[0] === 'Model' && t[0]?.[1]?.includes('Threat/Opportunity'));
    if (!main) throw new Error('AM-Bench Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(1)) {
      const model = r[0]?.trim();
      if (!model || !r[1]) continue;
      rows.push({
        model,
        setting: 'Threat and opportunity',
        score: numberCell(r[1]),
        metrics: {
          threatOnly: numberCell(r[2]),
          opportunityOnly: numberCell(r[3]),
          baseline: numberCell(r[4]),
        },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
