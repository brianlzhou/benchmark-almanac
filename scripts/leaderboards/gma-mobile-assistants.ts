import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'gma-mobile-assistants',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.27477',
  feed: 'https://arxiv.org/html/2608.27477',
  terms: 'Table 1 from the GMA mobile assistant benchmark paper (arXiv:2608.27477, CC BY 4.0).',
  headline: 'Overall strict task success rate across 300 mobile GUI assistant tasks.',
  stats: {
    subtaskAvg: { name: 'Overall Subtask Average', unit: '%' },
    atomic: { name: 'Atomic Success', unit: '%' },
    compositional: { name: 'Compositional Success', unit: '%' },
    crossApp: { name: 'Cross-Application Success', unit: '%' },
    realistic: { name: 'Realistic Success', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.27477');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /GMA/i.test(t.caption));
    if (!tbl) throw new Error('GMA Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /success/i.test(name) || isRefRow(name)) continue;
      const ov = firstNum(r[1]);
      const avg = firstNum(r[2]);
      if (ov === undefined || avg === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: ov,
        metrics: {
          subtaskAvg: avg,
          ...(firstNum(r[3]) !== undefined ? { atomic: firstNum(r[3])! } : {}),
          ...(firstNum(r[5]) !== undefined ? { compositional: firstNum(r[5])! } : {}),
          ...(firstNum(r[7]) !== undefined ? { crossApp: firstNum(r[7])! } : {}),
          ...(firstNum(r[9]) !== undefined ? { realistic: firstNum(r[9])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
