import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2607.27912';

const MODEL_MAP: Record<string, string> = {
  'Gemini-3-Flash': 'Gemini 3 Flash Preview',
  'Qwen-3.6-35B': 'Qwen3.6-35B-A3B',
  'Gemma-4-26B': 'Gemma 4 26B A4B',
};

const leaderboard: Leaderboard = {
  benchmark: 'ifhierbench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Prompt-level overall accuracy (%) across 600 nested hierarchical instruction-following prompts (Table 2)',
  terms: `Scores parsed from Table 2 of the IFHierBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    d0: { name: 'Depth 0', note: 'Prompt-level accuracy at constraint-tree depth 0 (%)' },
    d1: { name: 'Depth 1', note: 'Prompt-level accuracy at constraint-tree depth 1 (%)' },
    d2: { name: 'Depth 2', note: 'Prompt-level accuracy at constraint-tree depth 2 (%)' },
    d3: { name: 'Depth 3', note: 'Prompt-level accuracy at constraint-tree depth 3 (%)' },
  },
  stats: {
    instrOverall: { name: 'Instruction-Level', note: 'Instruction-level overall accuracy (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+2\b/i.test(tbl.caption) && tbl.rows.some((r) => /Prompt-Level/i.test(r.join(' '))));
    if (!t) throw new Error('ifhierbench: Table 2 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 12) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^model$/i.test(raw)) continue;
      const overall = firstNum(r[1] ?? '');
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      const d0 = firstNum(r[2] ?? '');
      const d1 = firstNum(r[3] ?? '');
      const d2 = firstNum(r[4] ?? '');
      const d3 = firstNum(r[5] ?? '');
      const instr = firstNum(r[7] ?? '');
      if (d0 !== undefined) metrics.d0 = round2(d0);
      if (d1 !== undefined) metrics.d1 = round2(d1);
      if (d2 !== undefined) metrics.d2 = round2(d2);
      if (d3 !== undefined) metrics.d3 = round2(d3);
      if (instr !== undefined) metrics.instrOverall = round2(instr);

      out.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw, 'IFHierBench'),
        score: round2(overall),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
