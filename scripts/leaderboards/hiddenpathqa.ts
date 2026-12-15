import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'hiddenpathqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.11802',
  feed: 'https://arxiv.org/html/2611.11802',
  terms: 'Table 2 from the HiddenPathQA paper (arXiv:2611.11802, CC BY 4.0).',
  headline: 'Accuracy on the Original split of HiddenPathQA across closed-book and KG-retrieval methods.',
  stats: {
    pseudoword: { name: 'Pseudoword Anti-Memorization Split', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.11802');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /HiddenPathQA/i.test(t.caption));
    if (!tbl) throw new Error('HiddenPathQA Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const method = r[1]?.trim() ?? '';
      if (!method || /method|oracle|upper\s*bound/i.test(method) || isRefRow(method)) continue;
      const qOrig = firstNum(r[2]);
      const qPseudo = firstNum(r[3]);
      const gOrig = firstNum(r[4]);
      const gPseudo = firstNum(r[5]);
      if (qOrig !== undefined) {
        rows.push({
          model: 'Qwen3-32B',
          setting: method,
          score: qOrig,
          ...(qPseudo !== undefined ? { metrics: { pseudoword: qPseudo } } : {}),
        });
      }
      if (gOrig !== undefined) {
        rows.push({
          model: 'GPT-5-mini',
          setting: method,
          score: gOrig,
          ...(gPseudo !== undefined ? { metrics: { pseudoword: gPseudo } } : {}),
        });
      }
    }
    return rows;
  },
};

export default board;
