// D3-Gym (arXiv:2604.27977, EMNLP 2026 Outstanding Paper): Constructing Real-World Verifiable Environments for
// Data-Driven Discovery. Reads Table B.4 (75-task subset evaluation) from arXiv HTML.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2604.27977';

const board: Leaderboard = {
  benchmark: 'd3-gym',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1501/',
  feed: `${FEED} (Table B.4, 75-task subset)`,
  terms: PAPER_TERMS,
  stats: {
    executionSuccess: { name: 'Execution Success', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);
    const t = tbls.find(
      (g) =>
        g.length >= 5 &&
        g[0]?.[0] === 'Model' &&
        /Evaluation Success/i.test(g[0]?.[1] ?? '') &&
        /Execution Success/i.test(g[0]?.[2] ?? ''),
    );
    if (!t) throw new Error('D3-Gym Table B.4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.trim();
      const evalSuccess = num(r[1]);
      const execSuccess = num(r[2]);
      if (!model || evalSuccess === undefined) continue;

      const metrics: Record<string, number> = {};
      if (execSuccess !== undefined) metrics.executionSuccess = execSuccess;

      rows.push({
        model,
        setting: '75-task subset',
        score: evalSuccess,
        metrics,
      });
    }

    return checked(rows, 4);
  },
};

export default board;
