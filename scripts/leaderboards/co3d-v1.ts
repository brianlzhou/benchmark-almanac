// CO3D v1 evaluates category-centric 3D object reconstruction and novel-view synthesis across real-world object categories.
// Reads Table 3 (category-centric mean performance over 10 categories) from the CO3D arXiv HTML paper, using test-unseen foreground mask IoU (%) as headline with PSNR and LPIPS in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2109.00512';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'co3d-v1',
  url: 'https://arxiv.org/abs/2109.00512',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Test-unseen foreground mask IoU (%) from Table 3 (10-category mean), with PSNR, LPIPS, and depth L1 error in stats.',
  stats: {
    psnr: { name: 'Test-unseen PSNR', unit: 'score', better: 'higher' },
    lpips: { name: 'Test-unseen LPIPS', unit: 'score', better: 'lower' },
    depthL1: { name: 'Test-unseen Depth L1', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[1]?.includes('test-unseen') && t[2]?.[0] === 'Method' && t[2]?.includes('PSNR'));
    if (!table) throw new Error('CO3D Table 3 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(3)) {
      const model = r[0]?.replace(/\s*\[\s*\d+\s*\]/g, '').replace(/\\gamma/g, 'gamma').trim();
      const psnr = num(r[5]);
      const lpips = num(r[6]);
      const depthL1 = num(r[7]);
      const iou = num(r[8]);
      if (!model || iou === undefined) continue;
      const metrics: Record<string, number> = {};
      if (psnr !== undefined) metrics.psnr = psnr;
      if (lpips !== undefined) metrics.lpips = lpips;
      if (depthL1 !== undefined) metrics.depthL1 = depthL1;
      rows.push({
        model,
        score: r2(iou <= 1.001 ? iou * 100 : iou),
        metrics,
      });
    }
    return checked(rows, 7);
  },
};

export default board;
