import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2605.03792';

function pct(raw: string | undefined): number | undefined {
  const v = firstNum(raw);
  return v === undefined ? undefined : round(v * 100, 1);
}

const board: Leaderboard = {
  benchmark: 'tribench-ko',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY-SA 4.0 (arXiv:2605.03792)',
  headline: 'Macro F1 (%) across eight Korean judicial risk dimensions (Table 2, scaled from 0 to 1)',
  parts: {
    hallucination: { name: 'Hallucination', group: 'Inaccuracy', unit: '%', better: 'higher' },
    omission: { name: 'Omission', group: 'Inaccuracy', unit: '%', better: 'higher' },
    misapplication: { name: 'Statutory Misapplication', group: 'Inaccuracy', unit: '%', better: 'higher' },
    demographicBias: { name: 'Demographic Bias', group: 'Bias', unit: '%', better: 'higher' },
    overcompliance: { name: 'Overcompliance', group: 'Bias', unit: '%', better: 'higher' },
    promptSensitivity: { name: 'Prompt Sensitivity', group: 'Inconsistency', unit: '%', better: 'higher' },
    nondeterminism: { name: 'Nondeterminism', group: 'Inconsistency', unit: '%', better: 'higher' },
    adjudicativeOverreach: { name: 'Adjudicative Overreach', group: 'Inconsistency', unit: '%', better: 'higher' },
  },
  aliases: {
    'gpt-5.4': 'gpt-5-4',
    'gpt-5.4-mini': 'gpt-5-4-mini',
    'Qwen3.5-9B': 'qwen3-5-9b',
    'phi-4': 'phi-4',
    'Ministral-3-8B-it': 'ministral-3-8b-instruct',
    'gemma-3-12b-it': 'gemma-3-12b',
    'Qwen3-8B': 'qwen3-8b',
    'EXAONE-3.5-7.8B-it': 'exaone-3-5-7-8b-instruct',
    'kanana-1.5-8b-it': 'kanana-1-5-8b-instruct-2505',
    'Llama-3.1-8B-it': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 2/i.test(t.caption) && /risk profile/i.test(t.caption));
    if (!tbl) throw new Error('TriBench-Ko Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || /^N\s*\(/i.test(name)) continue;
      const score = pct(r[1]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const keys = [
        'hallucination',
        'omission',
        'misapplication',
        'demographicBias',
        'overcompliance',
        'promptSensitivity',
        'nondeterminism',
        'adjudicativeOverreach',
      ];
      keys.forEach((k, idx) => {
        const v = pct(r[idx + 2]);
        if (v !== undefined) metrics[k] = v;
      });

      rows.push({
        model: guardSnapshot(name),
        score,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
