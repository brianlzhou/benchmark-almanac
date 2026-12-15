import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const COL_MAP: Record<string, string> = {
  qp: guardSnapshot('Qwen-Plus'),
  q7b: 'Qwen2.5-7B-Instruct',
  ds: 'DeepSeek-Chat (snapshot unspecified)',
  haiku: 'Claude 3.5 Haiku',
  scout: 'Llama 4 Scout',
  gemma: 'Gemma 3 12B',
};

const board: Leaderboard = {
  benchmark: 'ludobench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.05681',
  feed: 'https://arxiv.org/html/2604.05681',
  terms: 'Tables 4, 5, and 12 from the LudoBench paper (arXiv:2604.05681, CC BY 4.0).',
  headline: 'Average move agreement (%) with the Game-Theory optimal baseline agent across 480 stochastic Ludo decision spots.',
  stats: {
    extraTurnInvalid: { name: 'Extra turn illegal-move rate (neutral persona)', unit: '%', better: 'lower' },
    illegalMoveRate: { name: 'Illegal-move rate (neutral persona)', unit: '%', better: 'lower' },
    grudgeChangeRate: { name: 'Grudge framing decision change rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.05681');
    const tables = parseLtxTables(html);
    const t4 = tables.find((x) => /Table\s+4\b/i.test(x.caption) && /Illegal-move rate/i.test(x.caption));
    const t5 = tables.find((x) => /Table\s+5\b/i.test(x.caption) && /Cross-model comparison/i.test(x.caption));
    const t12 = tables.find((x) => /Table\s+12\b/i.test(x.caption) && /Grudge sensitivity/i.test(x.caption));
    if (!t5) throw new Error('LudoBench Table 5 not found');

    const header5 = t5.rows[0] ?? [];
    const gtRow = t5.rows.find((r) => /^GT align/i.test(r[0]?.trim() ?? ''));
    if (!gtRow) throw new Error('LudoBench Table 5 GT align row not found');

    const extraTurnByCol = new Map<string, number>();
    const invalidByCol = new Map<string, number>();
    if (t4) {
      const h4 = t4.rows[0] ?? [];
      const extra = t4.rows.find((r) => r[0] === 'extra_turn');
      for (let ci = 1; extra && ci < h4.length; ci++) {
        const cell = extra[ci]?.trim();
        if (/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(cell)) extraTurnByCol.set(h4[ci].trim().toLowerCase(), round(Number(cell) * 100, 2));
      }
      const meanRow = t4.rows.find((r) => /^Mean\s*\(excl\.\s*grudge\)/i.test(r[0]?.trim() ?? ''));
      if (meanRow) {
        for (let ci = 1; ci < h4.length; ci++) {
          const cell = (meanRow[ci] ?? '').trim();
          if (/^</.test(cell)) continue;
          const v = firstNum(cell);
          if (v !== undefined) invalidByCol.set((h4[ci] ?? '').trim().toLowerCase(), round(v * 100, 1));
        }
      }
    }

    const grudgeByCol = new Map<string, number>();
    if (t12) {
      const h12 = t12.rows[0] ?? [];
      const chgRow = t12.rows.find((r) => /^change_rate$/i.test(r[0]?.trim() ?? ''));
      if (chgRow) {
        for (let ci = 1; ci < h12.length; ci++) {
          const v = firstNum(chgRow[ci]);
          if (v !== undefined) grudgeByCol.set((h12[ci] ?? '').trim().toLowerCase(), round(v * 100, 1));
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let ci = 1; ci < header5.length; ci++) {
      const colKey = (header5[ci] ?? '').trim().toLowerCase();
      const model = COL_MAP[colKey];
      if (!model) continue;
      const gtAlign = firstNum(gtRow[ci]);
      if (gtAlign === undefined) continue;
      const extraTurnInvalid = extraTurnByCol.get(colKey);
      const illegalMoveRate = invalidByCol.get(colKey);
      const grudgeChangeRate = grudgeByCol.get(colKey);
      rows.push({
        model,
        score: gtAlign,
        metrics: {
          ...(extraTurnInvalid !== undefined ? { extraTurnInvalid } : {}),
          ...(illegalMoveRate !== undefined ? { illegalMoveRate } : {}),
          ...(grudgeChangeRate !== undefined ? { grudgeChangeRate } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
