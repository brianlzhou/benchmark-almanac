import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.03217';

const board: Leaderboard = {
  benchmark: 'malrulelib',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2601.03217)',
  headline: 'Cross-template Malrule Reasoning Accuracy without step traces (Cross MRA, %, Table 5)',
  parts: {
    cra: { name: 'Correct Problem Solving (CRA)', group: 'Core Reasoning', unit: '%', better: 'higher' },
    fmra: { name: 'Forward MRA (FMRA)', group: 'Misconception Application', unit: '%', better: 'higher' },
    sameMraNoSteps: { name: 'Same-Template MRA (No Steps)', group: 'Misconception Inference', unit: '%', better: 'higher' },
    sameMraSteps: { name: 'Same-Template MRA (With Steps)', group: 'Misconception Inference', unit: '%', better: 'higher' },
    crossMraSteps: { name: 'Cross-Template MRA (With Steps)', group: 'Misconception Inference', unit: '%', better: 'higher' },
  },
  aliases: {
    'gpt-oss-20b': 'gpt-oss-20b',
    'Phi-4': 'phi-4',
    'Phi-4-mini': 'phi-4-mini',
    'Llama-3.1-8B': 'llama-3-1-8b',
    'gpt-oss-120b': 'gpt-oss-120b',
    'Qwen3-80B-Think': 'qwen3-next-80b-a3b',
    'Qwen3-80B-Inst': 'qwen3-next-80b-a3b-instruct',
    'Llama-3.3-70B': 'llama-3-3-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 5:/i.test(t.caption) && /experimental conditions/i.test(t.caption));
    if (!tbl) throw new Error('MalruleLib Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^(Model|Small avg|Large avg|Overall)$/i.test(raw)) continue;
      const cra = firstNum(r[1]);
      const fmra = firstNum(r[2]);
      const sameNo = firstNum(r[4]);
      const crossNo = firstNum(r[6]);
      const sameSteps = firstNum(r[8]);
      const crossSteps = firstNum(r[10]);
      if (crossNo === undefined) continue;

      // Paper does not specify Apr 2025 vs 2507 snapshot or thinking mode for Qwen3-4B
      const model = /^Qwen3-4B$/i.test(raw) ? 'Qwen3-4B (snapshot unspecified)' : raw;
      const metrics: Record<string, number> = {};
      if (cra !== undefined) metrics.cra = cra;
      if (fmra !== undefined) metrics.fmra = fmra;
      if (sameNo !== undefined) metrics.sameMraNoSteps = sameNo;
      if (sameSteps !== undefined) metrics.sameMraSteps = sameSteps;
      if (crossSteps !== undefined) metrics.crossMraSteps = crossSteps;

      rows.push({
        model,
        score: crossNo,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
