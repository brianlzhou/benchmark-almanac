import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'msiu-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.40245',
  feed: 'https://arxiv.org/html/2611.40245',
  terms: 'Table 3 from the MSIU-Bench paper (arXiv:2611.40245, CC BY 4.0).',
  headline: 'Overall Core task-macro accuracy across 8,116 multimodal situational interaction understanding questions.',
  stats: {
    overallBinary: { name: 'Overall Binary Accuracy', unit: '%' },
    overallDmcq: { name: 'Overall D-MCQ Accuracy', unit: '%' },
    level1Core: { name: 'Level 1 Core', unit: '%' },
    level2Core: { name: 'Level 2 Core', unit: '%' },
    level3Core: { name: 'Level 3 Core', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.40245');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /MSIU-Bench/i.test(t.caption));
    if (!tbl) throw new Error('MSIU-Bench Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = (r[0]?.trim() ?? '').replace(/\s*\(\d+(?:\.\d+)?B\)\s*$/i, '').trim();
      if (!name || /model size/i.test(name) || isRefRow(name)) continue;
      const core = firstNum(r[10]);
      const binary = firstNum(r[11]);
      const dmcq = firstNum(r[12]);
      if (core === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: core,
        metrics: {
          ...(binary !== undefined ? { overallBinary: binary } : {}),
          ...(dmcq !== undefined ? { overallDmcq: dmcq } : {}),
          ...(firstNum(r[1]) !== undefined ? { level1Core: firstNum(r[1])! } : {}),
          ...(firstNum(r[4]) !== undefined ? { level2Core: firstNum(r[4])! } : {}),
          ...(firstNum(r[7]) !== undefined ? { level3Core: firstNum(r[7])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
