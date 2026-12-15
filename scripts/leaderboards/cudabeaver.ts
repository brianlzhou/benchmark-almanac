import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'cudabeaver',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.08455',
  feed: 'https://arxiv.org/html/2605.08455',
  terms: 'Tables 9 and 12 from the CUDABeaver paper (arXiv:2605.08455, CC BY 4.0).',
  headline: 'Default iterative debugging Pass@5 (K=5, H=4, feedback L3, performance gate p=0.7) across 213 failing CUDA workspaces.',
  stats: {
    passAt1: { name: 'Pass@1', unit: '%', better: 'higher' },
    debugRateAt5: { name: 'Debug Rate@5', unit: '%', better: 'higher' },
    repPassAt5: { name: 'Repeated Sampling Pass@5', unit: '%', better: 'higher' },
    stagnation: { name: 'Stagnation Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.08455');
    const tables = parseLtxTables(html);
    const t9 = tables.find((t) => /Table\s+9\b/i.test(t.caption) && /Iter/i.test(t.caption));
    const t12 = tables.find((t) => /Table\s+12\b/i.test(t.caption) && /Metric family snapshot/i.test(t.caption));
    if (!t9) throw new Error('CUDABeaver Table 9 not found');

    const extra = new Map<string, { passAt1?: number; debugRateAt5?: number; stagnation?: number }>();
    if (t12) {
      for (const r of t12.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        if (!name || isRefRow(name)) continue;
        extra.set(name.toLowerCase(), {
          passAt1: firstNum(r[1]),
          debugRateAt5: firstNum(r[2]),
          stagnation: firstNum(r[4]),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t9.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const iter = firstNum(r[1]);
      const rep = firstNum(r[2]);
      if (iter === undefined) continue;
      const ex = extra.get(name.toLowerCase()) ?? {};
      rows.push({
        model: guardSnapshot(name),
        score: iter,
        metrics: {
          ...(ex.passAt1 !== undefined ? { passAt1: ex.passAt1 } : {}),
          ...(ex.debugRateAt5 !== undefined ? { debugRateAt5: ex.debugRateAt5 } : {}),
          ...(rep !== undefined ? { repPassAt5: rep } : {}),
          ...(ex.stagnation !== undefined ? { stagnation: ex.stagnation } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
