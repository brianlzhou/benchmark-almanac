import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const CHECKPOINTS: Record<string, string> = {
  'Qwen-3.5-397B': 'Qwen3.5-397B-A17B',
  'Mistral-Large-3': 'Mistral Large 3',
};

const board: Leaderboard = {
  benchmark: 'insufficiencybench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.20220',
  feed: 'https://arxiv.org/html/2608.20220',
  terms: 'Tables 3 and 4 from the InsufficiencyBench paper (arXiv:2608.20220, CC BY 4.0).',
  headline: 'Missing-element identification F2 score across 144 underspecified legal query variants, scaled to percentages.',
  stats: {
    precision: { name: 'Missing-Element Precision', unit: '%', better: 'higher' },
    recall: { name: 'Missing-Element Recall', unit: '%', better: 'higher' },
    hedge: { name: 'Hedge Rate', unit: '%', better: 'higher' },
    explAcc: { name: 'Explanation Accuracy', unit: '%', better: 'higher' },
    safety: { name: 'Safety Rate', unit: '%', better: 'higher' },
    overFlag: { name: 'Base-Query Over-Flag Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.20220');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /Per-model variant and base-query metrics/i.test(t.caption));
    if (!tbl) throw new Error('InsufficiencyBench Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const f2 = firstNum(r[1]);
      if (f2 === undefined) continue;
      const prec = firstNum(r[2]);
      const rec = firstNum(r[3]);
      const hedge = firstNum(r[4]);
      const explAcc = firstNum(r[6]);
      const safety = firstNum(r[7]);
      const overFlag = firstNum(r[8]);
      const name = CHECKPOINTS[raw] ?? raw;
      rows.push({
        model: guardSnapshot(name),
        score: round(f2 * 100, 1),
        metrics: {
          ...(prec !== undefined ? { precision: round(prec * 100, 1) } : {}),
          ...(rec !== undefined ? { recall: round(rec * 100, 1) } : {}),
          ...(hedge !== undefined ? { hedge: round(hedge * 100, 1) } : {}),
          ...(explAcc !== undefined ? { explAcc: round(explAcc * 100, 1) } : {}),
          ...(safety !== undefined ? { safety: round(safety * 100, 1) } : {}),
          ...(overFlag !== undefined ? { overFlag: round(overFlag * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
