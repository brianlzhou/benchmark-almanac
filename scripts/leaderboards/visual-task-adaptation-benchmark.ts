// Visual Task Adaptation Benchmark (VTAB, arXiv:1910.04867, Table 6): top-1 accuracy (%) averaged
// across 19 visual classification tasks under lightweight hyperparameter sweep for 1000-example
// and full-dataset adaptation regimes across 18 representation learning methods.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1910.04867';

const TASKS: [string, string, number][] = [
  ['caltech101', 'Caltech101', 2],
  ['cifar100', 'CIFAR-100', 3],
  ['dtd', 'DTD', 4],
  ['flowers102', 'Flowers102', 5],
  ['pets', 'Pets', 6],
  ['sun397', 'Sun397', 7],
  ['svhn', 'SVHN', 8],
  ['camelyon', 'Camelyon', 9],
  ['eurosat', 'EuroSAT', 10],
  ['resisc45', 'Resisc45', 11],
  ['retinopathy', 'Retinopathy', 12],
  ['clevrCount', 'Clevr-Count', 13],
  ['clevrDist', 'Clevr-Dist', 14],
  ['dmLab', 'DM-Lab', 15],
  ['dsprLoc', 'dSpr-Loc', 16],
  ['dsprOri', 'dSpr-Ori', 17],
  ['kittiDist', 'KITTI-Dist', 18],
  ['snorbAzim', 'sNORB-Azim', 19],
  ['snorbElev', 'sNORB-Elev', 20],
];

const board: Leaderboard = {
  benchmark: 'visual-task-adaptation-benchmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/1910.04867',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Mean top-1 test accuracy (%) across 19 VTAB visual adaptation tasks under 1000-example and Full regimes (lightweight mode, Table 6).',
  parts: Object.fromEntries(TASKS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) => t.length >= 35 && t[0]?.length === 22 && t[0]?.[2] === 'Caltech101' && t[0]?.[21] === 'Mean' && t.some((r) => r[1] === 'WAE-GAN'),
    );
    if (!tbl) throw new Error('VTAB Table 6 not found');
    let regime = '1000-example';
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const reg = (r[0] ?? '').trim();
      if (/^1000$/i.test(reg)) regime = '1000-example';
      else if (/^Full$/i.test(reg)) regime = 'Full dataset';
      const model = (r[1] ?? '').trim();
      const mean = num(r[21]);
      if (!model || mean === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , idx] of TASKS) {
        const v = num(r[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, setting: regime, score: mean, metrics });
    }
    return checked(rows, 36);
  },
};

export default board;
