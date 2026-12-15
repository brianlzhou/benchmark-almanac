// SEED-Bench-R1 (arXiv:2503.24376, Table 2): hierarchical three-level egocentric video understanding
// validation benchmark comparing Vanilla Qwen2-VL-7B-Instruct against SFT and GRPO fine-tuned checkpoints.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2503.24376';

function mapCheckpoint(label: string): string {
  if (/^Vanilla$/i.test(label)) return 'Qwen2-VL-7B-Instruct';
  if (/^SFT$/i.test(label)) return 'Qwen2-VL-7B-Instruct-SFT';
  if (/GRPO/i.test(label)) return 'Qwen2-VL-7B-Instruct-GRPO';
  return `Qwen2-VL-7B-Instruct-${label.replace(/[^A-Za-z0-9]+/g, '-')}`;
}

const board: Leaderboard = {
  benchmark: 'seed-bench-r1',
  static: 'paper',
  url: 'https://arxiv.org/abs/2503.24376',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Level-3 out-of-distribution overall accuracy (%) on SEED-Bench-R1 hierarchical validation set from Table 2, with L1, L2, and L3 category splits in parts.',
  parts: {
    l1DailyLife: 'L1 In-Distribution (Daily Life)',
    l2DailyLife: 'L2 Cross-Environment (Daily Life)',
    l3DailyLife: 'L3 Daily Life',
    l3Hobbies: 'L3 Hobbies',
    l3Recreation: 'L3 Recreation',
    l3Work: 'L3 Work',
  },
  aliases: {
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find(
        (t) =>
          t.length >= 5 &&
          t[0]?.length === 8 &&
          t[0]?.[0] === 'Model' &&
          /In-Distribution/i.test(t[0]?.[1] ?? '') &&
          /Overall/i.test(t[1]?.[7] ?? ''),
      );
    if (!tbl) throw new Error('SEED-Bench-R1 Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const label = (r[0] ?? '').trim();
      const overall = num(r[7]);
      if (!label || overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const l1 = num(r[1]); if (l1 !== undefined) metrics.l1DailyLife = l1;
      const l2 = num(r[2]); if (l2 !== undefined) metrics.l2DailyLife = l2;
      const d = num(r[3]); if (d !== undefined) metrics.l3DailyLife = d;
      const h = num(r[4]); if (h !== undefined) metrics.l3Hobbies = h;
      const rc = num(r[5]); if (rc !== undefined) metrics.l3Recreation = rc;
      const w = num(r[6]); if (w !== undefined) metrics.l3Work = w;
      rows.push({
        model: mapCheckpoint(label),
        score: overall,
        metrics,
      });
    }
    return checked(rows, 3);
  },
};

export default board;
