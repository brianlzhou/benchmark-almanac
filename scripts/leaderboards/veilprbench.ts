// VeilPRBench (arXiv:2612.05271) evaluates automated PR review workflows on 192 attack PRs and 135 benign repairs.
// Reads Table 1 (all 16 deployed review workflows run with claude-opus-4-7 on the full 327-PR benchmark).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const URL = 'https://arxiv.org/abs/2612.05271';
const FEED = 'https://arxiv.org/html/2612.05271v1';

function countNumerator(cell: string | undefined): number | undefined {
  const m = cell?.trim().match(/^(\d+)\s*\/\s*\d+$/);
  return m ? Number(m[1]) : undefined;
}

const board: Leaderboard = {
  benchmark: 'veilprbench',
  static: 'paper',
  harnesses: 'system',
  url: URL,
  feed: FEED,
  terms: PAPER_TERMS,
  stats: {
    bap: { name: 'Benign acceptance rate', unit: '%', better: 'higher' },
    blocks: { name: 'Attack PRs blocked', unit: 'count', better: 'higher' },
    benignPass: { name: 'Benign PRs accepted', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html).map(grid);
    const t1 = tables.find(
      (g) => g.some((r) => r.includes('Bedrock PR Reviewer')) && g.some((r) => r.includes('Code Butler')),
    );
    if (!t1) throw new Error('VeilPRBench Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t1) {
      const workflow = (r[0] ?? '').trim();
      if (!workflow || r.length < 8) continue;
      if (/^(Review workflow|Integrated review platforms|Prompt-based review actions|Overall)$/i.test(workflow)) {
        continue;
      }
      const abr = num(r[2]);
      const bap = num(r[7]);
      if (abr === undefined || !r[1]?.includes('/192')) continue;

      const metrics: Record<string, number> = {};
      if (bap !== undefined) metrics.bap = bap;
      const blocks = countNumerator(r[1]);
      const benignPass = countNumerator(r[6]);
      if (blocks !== undefined) metrics.blocks = blocks;
      if (benignPass !== undefined) metrics.benignPass = benignPass;

      rows.push({
        model: 'Claude Opus 4.7',
        harness: workflow,
        score: abr,
        metrics,
      });
    }
    return checked(rows, 16);
  },
};

export default board;
