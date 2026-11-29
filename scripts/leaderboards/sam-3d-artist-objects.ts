// SAM 3D Artist Objects (SA-3DAO) shape reconstruction results from Table 1 of arXiv:2511.16624 (Meta).
// Headline is F1@0.01 (0 to 1, higher is better), with voxel IoU, Chamfer distance, and earth mover's
// distance kept as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2511.16624';
const HTML = 'https://arxiv.org/html/2511.16624';

const board: Leaderboard = {
  benchmark: 'sam-3d-artist-objects',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Table 1)`,
  terms: PAPER_TERMS,
  stats: {
    viou: { name: 'Voxel IoU', unit: 'score', better: 'higher' },
    chamfer: { name: 'Chamfer distance', unit: 'score', better: 'lower' },
    emd: { name: 'Earth mover distance', unit: 'score', better: 'lower' },
  },
  aliases: {
    'SAM 3D': 'sam-3d-objects',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      (g) => g[0]?.[1] === 'SA-3DAO' && g[1]?.[0] === 'Model' && g[1]?.[1]?.includes('F1@0.01'),
    );
    if (!t) throw new Error('SA-3DAO Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 5 || !r[0]) continue;
      rows.push({
        model: r[0].trim(),
        score: numberCell(r[1]),
        metrics: {
          viou: numberCell(r[2]),
          chamfer: numberCell(r[3]),
          emd: numberCell(r[4]),
        },
      });
    }
    return checked(rows, 5);
  },
};
export default board;
