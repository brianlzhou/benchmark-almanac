import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

// Exact identifiers from Table 9: Wan 2.2 -> Wan2.2-TI2V-5B, Cosmos 2.5 -> Cosmos-Predict2.5-2B
const CHECKPOINTS: Record<string, string> = {
  'Wan 2.2': 'Wan2.2-TI2V-5B',
  'Cosmos 2.5': 'Cosmos-Predict2.5-2B',
};

const board: Leaderboard = {
  benchmark: 'rigidbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.15555',
  feed: 'https://arxiv.org/html/2608.15555',
  terms: 'Tables 3 and 9 from the RigidBench paper (arXiv:2608.15555, CC BY 4.0).',
  headline: 'Mean active-object mask IoU across all 100 rigid-body physics rollouts, scaled to percentages, with 3D trajectory error (ATE-3D) and visual similarity metrics in stats.',
  stats: {
    ate3d: { name: '3D Trajectory Error (ATE-3D)', unit: 'score', better: 'lower' },
    ate2d: { name: '2D Trajectory Error (ATE)', unit: 'score', better: 'lower' },
    centroidL2: { name: 'Centroid L2 Error', unit: 'score', better: 'lower' },
    chamfer: { name: 'Chamfer Distance', unit: 'score', better: 'lower' },
    ssim: { name: 'Frame SSIM', unit: '%', better: 'higher' },
    lpips: { name: 'LPIPS', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.15555');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Full model comparison/i.test(t.caption));
    if (!tbl) throw new Error('RigidBench Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const iou = firstNum(r[1]);
      if (iou === undefined) continue;
      const l2 = firstNum(r[2]);
      const cham = firstNum(r[3]);
      const ate2d = firstNum(r[4]);
      const ate3d = firstNum(r[5]);
      const ssim = firstNum(r[7]);
      const lpips = firstNum(r[8]);
      const name = CHECKPOINTS[raw] ?? raw;
      rows.push({
        model: guardSnapshot(name),
        score: round(iou * 100, 1),
        metrics: {
          ...(ate3d !== undefined ? { ate3d } : {}),
          ...(ate2d !== undefined ? { ate2d } : {}),
          ...(l2 !== undefined ? { centroidL2: l2 } : {}),
          ...(cham !== undefined ? { chamfer: cham } : {}),
          ...(ssim !== undefined ? { ssim: round(ssim * 100, 1) } : {}),
          ...(lpips !== undefined ? { lpips } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
