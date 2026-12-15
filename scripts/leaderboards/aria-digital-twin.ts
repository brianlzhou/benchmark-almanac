// Aria Digital Twin evaluates egocentric 2D/3D object detection and instance segmentation across indoor first-person recordings.
// Table 2 reports overall 2D AP-box and AP-Mask for 2 baseline detectors (FPN and ViT-B/ViT-Det), joined with Table 7 per-category Box mAP parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2306.06362';

const board: Leaderboard = {
  benchmark: 'aria-digital-twin',
  static: 'paper',
  url: 'https://arxiv.org/abs/2306.06362',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2306.06362 with robots.txt allowing HTML access.',
  stats: {
    apMask: { name: 'AP-Mask (instance segmentation)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t2 = ts.find((g) => g[0]?.[1] === 'AP-box' && g[0]?.[2] === 'AP-Mask');
    if (!t2) throw new Error('Aria Digital Twin Table 2 not found');

    const t7 = ts.find((g) => g[0]?.[0] === 'Category' && g[0]?.[1] === 'FPN' && g[0]?.[3] === 'VIT-Det');
    const fpnParts: Record<string, number> = {};
    const vitParts: Record<string, number> = {};
    const partDefs: Record<string, { name: string; unit: string; better: 'higher' }> = {};
    if (t7) {
      for (const r of t7.slice(2)) {
        const cat = (r[0] ?? '').trim();
        const fb = num(r[1]);
        const vb = num(r[3]);
        if (!cat || fb === undefined || vb === undefined) continue;
        const key = 'cat_' + cat.toLowerCase().replace(/[^a-z0-9]+/g, '_');
        partDefs[key] = { name: `${cat} Box AP`, unit: 'score', better: 'higher' };
        fpnParts[key] = fb;
        vitParts[key] = vb;
      }
      if (Object.keys(partDefs).length) board.parts = partDefs;
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[1]);
      const apMask = num(r[2]);
      if (!raw || score === undefined) continue;
      const isVit = /VIT/i.test(raw);
      const model = isVit ? 'ViT-Det (ViT-B)' : raw;
      const metrics: Record<string, number> = { ...(isVit ? vitParts : fpnParts) };
      if (apMask !== undefined) metrics.apMask = apMask;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 2);
  },
};

export default board;
