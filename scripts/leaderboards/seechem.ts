import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'seechem',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.14655',
  feed: 'https://arxiv.org/html/2612.14655',
  terms: 'Table 2 from the SeeChem paper (arXiv:2612.14655, CC BY 4.0).',
  headline: 'Overall strict accuracy across all three 3D molecular reasoning layers and chemical tasks in SeeChem.',
  stats: {
    e2s1: { name: 'E2 Layer S1', unit: '%' },
    e2s3: { name: 'E2 Layer S3', unit: '%' },
    bds1: { name: 'BD Layer S1', unit: '%' },
    bds3: { name: 'BD Layer S3', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2612.14655');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && t.rows[0]?.some((c) => /Avg\./i.test(c)));
    if (!tbl) throw new Error('SeeChem Table 2 Avg subtable not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /closed-source|general-purpose|chemistry-specialized/i.test(name) || isRefRow(name)) continue;
      const avg = firstNum(r[r.length - 1]);
      if (avg === undefined || r.length < 9) continue;
      rows.push({
        model: guardSnapshot(name),
        score: avg,
        metrics: {
          ...(firstNum(r[3]) !== undefined ? { e2s1: firstNum(r[3])! } : {}),
          ...(firstNum(r[5]) !== undefined ? { e2s3: firstNum(r[5])! } : {}),
          ...(firstNum(r[6]) !== undefined ? { bds1: firstNum(r[6])! } : {}),
          ...(firstNum(r[8]) !== undefined ? { bds3: firstNum(r[8])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
