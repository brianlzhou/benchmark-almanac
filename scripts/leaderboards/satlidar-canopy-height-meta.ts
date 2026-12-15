// Meta SatLidar Canopy Height evaluates satellite-to-canopy-height prediction against airborne lidar measurements on held-out out-of-distribution regions.
// Table 17 of the benchmark-introducing DINOv3 paper publishes MAE (lower is better) and R2 across SatLidar Test, Neon Test, and Sao Paulo held-out regions for five vision backbones.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2508.10104';

const board: Leaderboard = {
  benchmark: 'satlidar-canopy-height-meta',
  static: 'paper',
  url: 'https://arxiv.org/abs/2508.10104',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2508.10104 with robots.txt allowing HTML access.',
  headline: 'Mean canopy-height MAE (meters, lower is better) across 3 held-out SatLidar OOD test sets (Table 17)',
  parts: {
    satlidar_test_mae: 'SatLidar Test MAE',
    neon_test_mae: 'NEON Test MAE',
    sao_paulo_mae: 'Sao Paulo Test MAE',
  },
  stats: {
    backboneParamsM: { name: 'DINOv3 backbone parameters', unit: 'millions', note: 'Figure 16(a) gives the parameter count for the encoder alone. The DPT decoder is separate.' },
    satlidar_test_r2: { name: 'SatLidar Test R2', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      tbl => tbl[1]?.includes('SatLidar Test') && tbl[1]?.includes('Neon Test'),
    );
    if (!t) throw new Error('DINOv3 SatLidar Table 17 not found');

    const sizes = tables.find((g) => g[1]?.join('|') === 'Model|#Params|Res. 256|Res. 512'
      && g.some((r) => r[0] === 'ViT-7B'));
    const satTestMae = t[1].findIndex((h, c) => h === 'SatLidar Test' && /MAE/i.test(t[2][c] ?? ''));
    const satTestR2 = t[1].findIndex((h, c) => h === 'SatLidar Test' && /R/i.test(t[2][c] ?? ''));
    const neonMae = t[1].findIndex((h, c) => h === 'Neon Test' && /MAE/i.test(t[2][c] ?? ''));
    const spMae = t[1].findIndex((h, c) => /Paulo/i.test(h ?? '') && /MAE/i.test(t[2][c] ?? ''));
    if (satTestMae < 0 || neonMae < 0 || spMae < 0) throw new Error('SatLidar MAE columns not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(3)) {
      const methodRaw = (r[0] ?? '').trim();
      const arch = (r[1] ?? '').trim();
      if (!methodRaw) continue;
      const m1 = num(r[satTestMae]);
      const m2 = num(r[neonMae]);
      const m3 = num(r[spMae]);
      if (m1 === undefined || m2 === undefined || m3 === undefined) continue;
      const r2 = satTestR2 >= 0 ? num(r[satTestR2]) : undefined;
      const pretrainedOnly = methodRaw.includes('∗') || methodRaw.includes('*');
      const cleanMethod = methodRaw.replace(/[∗*]/g, '').trim();
      const model = `${cleanMethod} (${arch})`;
      const score = Math.round(((m1 + m2 + m3) / 3) * 100) / 100;
      const metrics: Record<string, number> = {
        satlidar_test_mae: m1,
        neon_test_mae: m2,
        sao_paulo_mae: m3,
      };
      if (cleanMethod === 'DINOv3 Web' || cleanMethod === 'DINOv3 Sat') {
        const count = sizes?.find((v) => v[0] === arch)?.[1]?.match(/^(\d+)M$/);
        if (count) metrics.backboneParamsM = Number(count[1]);
      }
      if (r2 !== undefined) metrics.satlidar_test_r2 = r2;
      rows.push(
        pretrainedOnly
          ? { model, setting: 'Official pretrained baseline', score, metrics }
          : { model, setting: 'DPT decoder on SatLidar', score, metrics },
      );
    }
    return checked(rows);
  },
};

export default board;
