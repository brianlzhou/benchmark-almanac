import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const MULTI_SIZE = new Set(['LlamaGuard-3', 'ShieldGemma', 'Qwen3Guard', 'PolyGuard', 'YuFeng-XGuard']);

const board: Leaderboard = {
  benchmark: 'trace-reasoning-safety',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.24232',
  feed: 'https://arxiv.org/html/2608.24232',
  terms: 'Table 2 from the TRACE paper (arXiv:2608.24232, CC BY 4.0).',
  headline: 'Unweighted mean safety classification F1 across Prompt, Reasoning Trace, and Final Response stages on the full bilingual TRACE benchmark.',
  parts: {
    prompt: 'Prompt',
    reasoningTrace: 'Reasoning Trace',
    finalResponse: 'Final Response',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.24232');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /F1-scores.*on TRACE/i.test(t.caption));
    if (!tbl) throw new Error('TRACE Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const base = r[0]?.trim() ?? '';
      const params = r[1]?.trim() ?? '';
      if (!base || /^Guardrail Model$/i.test(base) || isRefRow(base)) continue;
      const pF1 = firstNum(r[4]);
      const rF1 = firstNum(r[7]);
      const fF1 = firstNum(r[10]);
      if (pF1 === undefined || rF1 === undefined || fF1 === undefined) continue;
      const name = MULTI_SIZE.has(base) && params ? `${base} ${params}` : base;
      const paramNum = firstNum(params);
      rows.push({
        model: guardSnapshot(name),
        score: round((pF1 + rF1 + fF1) / 3, 2),
        ...(paramNum !== undefined ? { params: paramNum } : {}),
        metrics: {
          prompt: pF1,
          reasoningTrace: rF1,
          finalResponse: fF1,
        },
      });
    }
    return rows;
  },
};

export default board;
