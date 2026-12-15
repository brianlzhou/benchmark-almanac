// ImageNet32 evaluates image classification across 1,000 ImageNet classes downsampled to 32x32 resolution.
// Reads Table 1 from the downsampled ImageNet arXiv HTML paper, converting WRN-28-k Top-1 and Top-5 error rates to accuracy (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1707.08819';
const r2 = (v: number) => Math.round(v * 100) / 100;
const dec = (s: string | undefined) => num((s ?? '').replace(',', '.'));

const board: Leaderboard = {
  benchmark: 'imagenet32',
  url: 'https://arxiv.org/abs/1707.08819',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Top-1 accuracy (100 minus Top-1 error, %) on ImageNet 32x32 from Table 1, with Top-5 accuracy in stats.',
  stats: {
    top5: { name: 'Top-5 accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.includes('Top-1 error') && t[0]?.includes('Top-5 error'));
    if (!table) throw new Error('ImageNet32 Table 1 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (!/ImageNet32x32/i.test(r[0] ?? '')) continue;
      const k = (r[1] ?? '').trim();
      const top1Err = dec(r[3]);
      const top5Err = dec(r[4]);
      if (!k || top1Err === undefined) continue;
      const metrics: Record<string, number> = {};
      if (top5Err !== undefined) metrics.top5 = r2(100 - top5Err);
      rows.push({
        model: `WRN-28-${k}`,
        score: r2(100 - top1Err),
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
