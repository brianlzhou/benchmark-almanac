import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^qwen3-480b-a35b$/i.test(s)) return 'Qwen3-Coder-480B-A35B';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'classeval-pro',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.26923',
  feed: 'https://arxiv.org/html/2604.26923',
  terms: 'Table 4 from the ClassEval-Pro paper (arXiv:2604.26923, CC BY 4.0).',
  headline: 'Class-level full-success Pass@1 across 300 Python classes under five structured generation strategies.',
  stats: {
    classFullPass3: { name: 'Class-Level Full Pass@3', unit: '%', better: 'higher' },
    classFullPass5: { name: 'Class-Level Full Pass@5', unit: '%', better: 'higher' },
    classPartialPass1: { name: 'Class-Level Partial Pass@1', unit: '%', better: 'higher' },
    methodFullPass1: { name: 'Method-Level Full Pass@1', unit: '%', better: 'higher' },
    methodPartialPass1: { name: 'Method-Level Partial Pass@1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.26923');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /different generation strategies/i.test(t.caption));
    if (!tbl) throw new Error('ClassEval-Pro Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(3)) {
      const raw = r[0]?.trim() ?? '';
      const strategy = r[1]?.trim() ?? '';
      if (!raw || !strategy || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const p1 = firstNum(r[2]);
      const p3 = firstNum(r[3]);
      const p5 = firstNum(r[4]);
      const cp1 = firstNum(r[5]);
      const mp1 = firstNum(r[8]);
      const mpp1 = firstNum(r[11]);
      if (p1 === undefined) continue;
      rows.push({
        model: normalizeModel(raw),
        setting: strategy,
        score: p1,
        metrics: {
          ...(p3 !== undefined ? { classFullPass3: p3 } : {}),
          ...(p5 !== undefined ? { classFullPass5: p5 } : {}),
          ...(cp1 !== undefined ? { classPartialPass1: cp1 } : {}),
          ...(mp1 !== undefined ? { methodFullPass1: mp1 } : {}),
          ...(mpp1 !== undefined ? { methodPartialPass1: mpp1 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
