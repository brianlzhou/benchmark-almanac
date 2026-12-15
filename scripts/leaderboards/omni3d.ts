// Omni3D evaluates monocular 3D object detection across unified indoor and outdoor camera datasets.
// Reads Table 2 from the Cube R-CNN arXiv HTML paper, reporting overall Omni3D AP_3D (%) as headline with outdoor, KITTI, and nuScenes AP_3D in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2207.10660';
const cleanNum = (s: string | undefined) => {
  const t = (s ?? '').replace(/^0\s+(?=\d)/, '').split(/\s+[+-]/)[0].trim();
  return num(t);
};

const board: Leaderboard = {
  benchmark: 'omni3d',
  url: 'https://arxiv.org/abs/2207.10660',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Overall Omni3D AP_3D (%) from Table 2 for models evaluated on the full benchmark, with Omni3D_OUT, KITTI, and nuScenes AP_3D in stats.',
  stats: {
    apOut: { name: 'Omni3D_OUT AP_3D', unit: '%', better: 'higher' },
    apKit: { name: 'KITTI AP_3D', unit: '%', better: 'higher' },
    apNu: { name: 'nuScenes AP_3D', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.includes('Omni3D') && t[1]?.[0] === 'Method' && t.some((r) => /Cube R-CNN/.test(r[0] ?? '')),
    );
    if (!table) throw new Error('Omni3D Table 2 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = (r[0] ?? '').replace(/\s*\[\s*\d+\s*\]/g, '').trim();
      const apAll = cleanNum(r[5]);
      if (!model || apAll === undefined) continue;
      const metrics: Record<string, number> = {};
      const apKit = cleanNum(r[2]); if (apKit !== undefined) metrics.apKit = apKit;
      const apNu = cleanNum(r[3]); if (apNu !== undefined) metrics.apNu = apNu;
      const apOut = cleanNum(r[4]); if (apOut !== undefined) metrics.apOut = apOut;
      rows.push({ model, score: apAll, metrics });
    }
    return checked(rows, 8);
  },
};

export default board;
