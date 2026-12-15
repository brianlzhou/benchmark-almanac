import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

// Full model names verified from Section 4 (Models) of arXiv:2605.03356:
// GPT-5, Claude-4.5 (Sonnet), LLaMA-4 (Maverick), Qwen3-32B, and Gemma-3-27B.
const MODEL_MAP: Record<string, string> = {
  'Claude-4.5': 'Claude Sonnet 4.5',
  'LLaMA-4': 'Llama 4 Maverick',
};

const board: Leaderboard = {
  benchmark: 'postcondbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.03356',
  feed: 'https://arxiv.org/html/2605.03356',
  terms: 'Table 2 from the PostcondBench paper (arXiv:2605.03356, CC BY 4.0).',
  headline: 'Postcondition completeness Comp@1 (scaled to percentage) aggregated across Python, Java, and all three input settings.',
  stats: {
    corrAt1: { name: 'Correctness Corr@1', unit: '%', better: 'higher' },
    gapAt1: { name: 'Correctness-Completeness Gap @1', unit: '%', better: 'lower' },
    compPerCorr1: { name: 'Conditional Completeness Comp/Corr @1', unit: '%', better: 'higher' },
    corrAt3: { name: 'Correctness Corr@3', unit: '%', better: 'higher' },
    compAt3: { name: 'Completeness Comp@3', unit: '%', better: 'higher' },
    corrAt5: { name: 'Correctness Corr@5', unit: '%', better: 'higher' },
    compAt5: { name: 'Completeness Comp@5', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.03356');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Postcondition generation performance of LLMs/i.test(t.caption));
    if (!tbl) throw new Error('PostcondBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const corr1 = firstNum(r[1]);
      const comp1 = firstNum(r[2]);
      const gap1 = firstNum(r[3]);
      const ratio1 = firstNum(r[4]);
      const corr3 = firstNum(r[5]);
      const comp3 = firstNum(r[6]);
      const corr5 = firstNum(r[9]);
      const comp5 = firstNum(r[10]);
      if (comp1 === undefined) continue;
      const model = MODEL_MAP[raw] ?? raw;
      rows.push({
        model: guardSnapshot(model),
        score: round(comp1 * 100, 1),
        metrics: {
          ...(corr1 !== undefined ? { corrAt1: round(corr1 * 100, 1) } : {}),
          ...(gap1 !== undefined ? { gapAt1: round(gap1 * 100, 1) } : {}),
          ...(ratio1 !== undefined ? { compPerCorr1: round(ratio1 * 100, 1) } : {}),
          ...(corr3 !== undefined ? { corrAt3: round(corr3 * 100, 1) } : {}),
          ...(comp3 !== undefined ? { compAt3: round(comp3 * 100, 1) } : {}),
          ...(corr5 !== undefined ? { corrAt5: round(corr5 * 100, 1) } : {}),
          ...(comp5 !== undefined ? { compAt5: round(comp5 * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
