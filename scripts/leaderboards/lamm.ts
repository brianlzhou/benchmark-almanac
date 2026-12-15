// LAMM evaluates multimodal LLMs on 2D vision and 3D point cloud instruction-following tasks.
// Reads Table 4 from the LAMM arXiv HTML paper, reporting GPT Metric as headline with Binary-Loc Metric in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2306.06687';

const board: Leaderboard = {
  benchmark: 'lamm',
  url: 'https://arxiv.org/abs/2306.06687',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'GPT Metric score from Table 4 across 2D multimodal instruction-following tasks, with Binary-Loc Metric in stats.',
  stats: {
    binaryLoc: { name: 'Binary-Loc Metric', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.includes('LLaVA') && t.some((r) => /GPT Metric/i.test(r[0] ?? '')),
    );
    if (!table) throw new Error('LAMM Table 4 missing');
    const gptRow = table.find((r) => /GPT Metric/i.test(r[0] ?? ''));
    const binRow = table.find((r) => /Binary-Loc/i.test(r[0] ?? ''));
    if (!gptRow) throw new Error('LAMM GPT Metric row missing');
    const rows: LeaderboardRow[] = [];
    for (let c = 1; c < table[0].length; c++) {
      const model = (table[0][c] ?? '').trim();
      const score = num(gptRow[c]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const bin = num(binRow?.[c]);
      if (bin !== undefined) metrics.binaryLoc = bin;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 4);
  },
};

export default board;
