import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'edit2tikz',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.13441',
  feed: 'https://arxiv.org/html/2608.13441',
  terms: 'Table 3 from the Edit2TikZ paper (arXiv:2608.13441, CC BY 4.0).',
  headline: 'Edit Correctness Score (ECS, 0 to 100) across 1,548 scientific TikZ figure editing tasks, with compilation rate and restoration score in stats.',
  stats: {
    compRate: { name: 'Compilation Success Rate', unit: '%', better: 'higher' },
    rsTotal: { name: 'Restoration Score (RS)', unit: '%', better: 'higher' },
    cbleu: { name: 'Code BLEU (cBLEU)', unit: 'score', better: 'higher' },
    ted: { name: 'Tree Edit Distance (TED)', unit: 'score', better: 'lower' },
    dsim: { name: 'DINO Image Similarity', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.13441');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /14 mainstream MLLMs/i.test(t.caption));
    if (!tbl) throw new Error('Edit2TikZ Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || /^(?:Proprietary|Open-Source)/i.test(name) || isRefRow(name)) continue;
      const ecs = firstNum(r[9]);
      if (ecs === undefined) continue;
      const compRate = firstNum(r[1]);
      const cbleu = firstNum(r[2]);
      const ted = firstNum(r[3]);
      const dsim = firstNum(r[4]);
      const rsTotal = firstNum(r[8]);
      rows.push({
        model: guardSnapshot(name),
        score: ecs,
        metrics: {
          ...(compRate !== undefined ? { compRate } : {}),
          ...(rsTotal !== undefined ? { rsTotal } : {}),
          ...(cbleu !== undefined ? { cbleu } : {}),
          ...(ted !== undefined ? { ted } : {}),
          ...(dsim !== undefined ? { dsim } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
