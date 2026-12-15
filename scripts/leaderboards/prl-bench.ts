import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'prl-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.15411',
  feed: 'https://arxiv.org/html/2604.15411',
  terms: 'Table 2 from the PRL-Bench paper (arXiv:2604.15411, CC BY 4.0).',
  headline: 'Global rubric-graded score (0 to 100 scale, %) across 100 frontier research physics problems from Physical Review Letters.',
  parts: {
    astro: 'Astrophysics',
    condMat: 'Condensed Matter',
    hep: 'High Energy Physics',
    quantum: 'Quantum Physics',
    stat: 'Statistical Physics',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.15411');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /Average score of state-of-the-art LLMs on PRL-Bench/i.test(x.caption));
    if (!t) throw new Error('PRL-Bench Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const astro = firstNum(r[1]);
      const condMat = firstNum(r[2]);
      const hep = firstNum(r[3]);
      const quantum = firstNum(r[4]);
      const stat = firstNum(r[5]);
      const global = firstNum(r[6]);
      if (global === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: global,
        metrics: {
          ...(astro !== undefined ? { astro } : {}),
          ...(condMat !== undefined ? { condMat } : {}),
          ...(hep !== undefined ? { hep } : {}),
          ...(quantum !== undefined ? { quantum } : {}),
          ...(stat !== undefined ? { stat } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
