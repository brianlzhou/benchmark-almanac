import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'graphniah',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.41704',
  feed: 'https://arxiv.org/html/2610.41704',
  terms: 'Table 23 from the GraphNIAH paper (arXiv:2610.41704, CC BY 4.0).',
  headline: 'Overall accuracy pooled across all question depths (k=4, 8, 16, 32) at low reasoning effort.',
  stats: {
    depth4: { name: 'Depth k=4', unit: '%' },
    depth8: { name: 'Depth k=8', unit: '%' },
    depth16: { name: 'Depth k=16', unit: '%' },
    depth32: { name: 'Depth k=32', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.41704');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+23\b/i.test(t.caption) && /question depth experiment/i.test(t.caption));
    if (!tbl) throw new Error('GraphNIAH Table 23 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^#?examples/i.test(name) || isRefRow(name)) continue;
      const ov = firstNum(r[5]);
      if (ov === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: ov,
        metrics: {
          ...(firstNum(r[1]) !== undefined ? { depth4: firstNum(r[1])! } : {}),
          ...(firstNum(r[2]) !== undefined ? { depth8: firstNum(r[2])! } : {}),
          ...(firstNum(r[3]) !== undefined ? { depth16: firstNum(r[3])! } : {}),
          ...(firstNum(r[4]) !== undefined ? { depth32: firstNum(r[4])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
