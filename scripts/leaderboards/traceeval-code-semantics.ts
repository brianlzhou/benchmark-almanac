import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'traceeval-code-semantics',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.11006',
  feed: 'https://arxiv.org/html/2605.11006',
  terms: 'Table 3 from the TraceEval paper (arXiv:2605.11006, CC BY 4.0).',
  headline: 'Zero-shot average edge-level F1 across Python, JavaScript, and Java on the 2,129-program TraceEval test set.',
  parts: {
    python: 'Python F1',
    javascript: 'JavaScript F1',
    java: 'Java F1',
  },
  stats: {
    precision: { name: 'Average Precision', unit: '%', better: 'higher' },
    recall: { name: 'Average Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.11006');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Edge-level precision/i.test(t.caption));
    if (!tbl) throw new Error('TraceEval Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const python = firstNum(r[3]);
      const javascript = firstNum(r[6]);
      const java = firstNum(r[9]);
      const precision = firstNum(r[10]);
      const recall = firstNum(r[11]);
      const avgF1 = firstNum(r[12]);
      if (avgF1 === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: avgF1,
        metrics: {
          ...(python !== undefined ? { python } : {}),
          ...(javascript !== undefined ? { javascript } : {}),
          ...(java !== undefined ? { java } : {}),
          ...(precision !== undefined ? { precision } : {}),
          ...(recall !== undefined ? { recall } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
