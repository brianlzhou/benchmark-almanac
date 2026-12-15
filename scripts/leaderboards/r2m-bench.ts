import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'r2m-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.27328',
  feed: 'https://arxiv.org/html/2608.27328',
  terms: 'Table 2 from the R2M-Bench paper (arXiv:2608.27328, CC BY 4.0).',
  headline: 'Template-balanced Overall Normalized Memory Ratio (NMR) across five revisit-consistency families for action-conditioned video world models, scaled to percentages (excluding the explicit-3D WonderWorld reference).',
  stats: {
    psnrNmr: { name: 'PSNR NMR', unit: '%', better: 'higher' },
    ssimNmr: { name: 'SSIM NMR', unit: '%', better: 'higher' },
    dinoNmr: { name: 'DINO Similarity NMR', unit: '%', better: 'higher' },
    geoInlierNmr: { name: 'Geometric Inlier NMR', unit: '%', better: 'higher' },
    stateConsNmr: { name: 'Persistent State NMR', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.27328');
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) => /Table\s+2\b/i.test(t.caption) && t.rows.some((r) => /Normalized Memory Ratio/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('R2M-Bench Table 2 NMR panel not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^(?:Normalized Memory Ratio|Method|WonderWorld)$/i.test(name) || isRefRow(name)) continue;
      const overall = firstNum(r[14]);
      if (overall === undefined) continue;
      const params = r[1]?.trim().match(/^(\d+(?:\.\d+)?)B$/);
      const psnr = firstNum(r[3]);
      const ssim = firstNum(r[4]);
      const dino = firstNum(r[6]);
      const geo = firstNum(r[12]);
      const state = firstNum(r[13]);
      rows.push({
        model: guardSnapshot(name),
        ...(params ? { params: Number(params[1]) } : {}),
        score: round(overall * 100, 1),
        metrics: {
          ...(psnr !== undefined ? { psnrNmr: round(psnr * 100, 1) } : {}),
          ...(ssim !== undefined ? { ssimNmr: round(ssim * 100, 1) } : {}),
          ...(dino !== undefined ? { dinoNmr: round(dino * 100, 1) } : {}),
          ...(geo !== undefined ? { geoInlierNmr: round(geo * 100, 1) } : {}),
          ...(state !== undefined ? { stateConsNmr: round(state * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
