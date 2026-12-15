import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'kimi-k-3': 'Kimi K3',
};

const board: Leaderboard = {
  benchmark: 'worldbench-voxel',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.10622',
  feed: 'https://arxiv.org/html/2610.10622',
  terms: 'Table 6 from the WorldBench Voxel paper (arXiv:2610.10622, CC BY 4.0).',
  headline: 'Normalized total score (out of 280, scaled to percentage) across five interactive Three.js floating voxel island rubric categories.',
  stats: {
    rawTotal: { name: 'Total Points (out of 280)', unit: 'score' },
    wc003: { name: 'WC003 Rubric Score', unit: '%' },
    wc004: { name: 'WC004 Rubric Score', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.10622');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /ordered by total/i.test(t.caption));
    if (!tbl) throw new Error('WorldBench-Voxel Table 6 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^model$/i.test(name) || isRefRow(name)) continue;
      const wc3 = firstNum(r[3]);
      const wc4 = firstNum(r[4]);
      const total = firstNum(r[6]);
      if (total === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: round((total / 280) * 100, 2),
        metrics: {
          rawTotal: total,
          ...(wc3 !== undefined ? { wc003: wc3 } : {}),
          ...(wc4 !== undefined ? { wc004: wc4 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
