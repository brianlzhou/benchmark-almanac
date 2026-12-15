import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'taod2c-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.10374',
  feed: 'https://arxiv.org/html/2610.10374',
  terms: 'Table 2 from the TaoD2C-Bench paper (arXiv:2610.10374, CC BY 4.0).',
  headline: 'End-to-end UI code generation visual fidelity (CV) on 421 commercial design-to-code tasks.',
  stats: {
    typeF1: { name: 'Code Type Micro F1', unit: '%' },
    propsF1: { name: 'Code Props Micro F1', unit: '%' },
    groupF1: { name: 'Code Group Micro F1', unit: '%' },
    ves: { name: 'Visual Embedding Similarity', unit: '%' },
    mae: { name: 'Layout MAE', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.10374');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /421 designs/i.test(t.caption));
    if (!tbl) throw new Error('TaoD2C-Bench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const typeF1 = firstNum(r[1]);
      const propsF1 = firstNum(r[2]);
      const groupF1 = firstNum(r[3]);
      const cv = firstNum(r[6]);
      const ves = firstNum(r[7]);
      const mae = firstNum(r[8]);
      if (cv === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: cv,
        metrics: {
          ...(typeF1 !== undefined ? { typeF1 } : {}),
          ...(propsF1 !== undefined ? { propsF1 } : {}),
          ...(groupF1 !== undefined ? { groupF1 } : {}),
          ...(ves !== undefined ? { ves: round(ves * 100, 2) } : {}),
          ...(mae !== undefined ? { mae } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
