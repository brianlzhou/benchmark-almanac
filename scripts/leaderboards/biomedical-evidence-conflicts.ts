import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'biomedical-evidence-conflicts',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.41125',
  feed: 'https://arxiv.org/html/2611.41125',
  terms: 'Table 4 from the Biomedical Evidence Conflicts paper (arXiv:2611.41125, CC BY 4.0).',
  headline: 'Task 2 Direct QA behavioral accuracy across 3,602 conflicting biomedical evidence questions.',
  stats: {
    task1Acc: { name: 'Task 1 Recognition Accuracy', unit: '%' },
    task2CatAcc: { name: 'Task 2 Category-Assisted Accuracy', unit: '%' },
    task3DirectAcc: { name: 'Task 3 Direct QA Agreement Accuracy', unit: '%' },
    task3CatAcc: { name: 'Task 3 Category-Assisted Agreement Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.41125');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /3,602 benchmark questions/i.test(t.caption));
    if (!tbl) throw new Error('Biomedical Evidence Conflicts Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /local general|biomedical specialist|api-served/i.test(name) || isRefRow(name)) continue;
      const t1 = firstNum(r[1]);
      const t2d = firstNum(r[3]);
      const t2c = firstNum(r[5]);
      const t3d = firstNum(r[7]);
      const t3c = firstNum(r[9]);
      if (t2d === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: t2d,
        metrics: {
          ...(t1 !== undefined ? { task1Acc: t1 } : {}),
          ...(t2c !== undefined ? { task2CatAcc: t2c } : {}),
          ...(t3d !== undefined ? { task3DirectAcc: t3d } : {}),
          ...(t3c !== undefined ? { task3CatAcc: t3c } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
