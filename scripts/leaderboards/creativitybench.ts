import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

// Exact open-weight checkpoints verified from Appendix F Figures 26 and 27 of arXiv:2605.02910.
const MODEL_MAP: Record<string, string> = {
  'Llama-3-70B': 'Llama-3.3-70B-Instruct',
  'Ministral-3-14B': 'Ministral-3-14B-Reasoning-2512',
};

const board: Leaderboard = {
  benchmark: 'creativitybench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.02910',
  feed: 'https://arxiv.org/html/2605.02910',
  terms: 'Table 3 from the CreativityBench paper (arXiv:2605.02910, CC BY 4.0).',
  headline: 'Gold tool-and-part selection accuracy (Gold Correct, scaled to percentage) across CreativityBench physical repurposing tasks.',
  stats: {
    entityCorrect: { name: 'Entity Correctness', unit: '%', better: 'higher' },
    constraintUse: { name: 'Use Constraint Coverage (1-5)', unit: 'score', better: 'higher' },
    constraintEnv: { name: 'Environment Constraint Coverage (1-5)', unit: 'score', better: 'higher' },
    constraintRcpt: { name: 'Recipient Constraint Coverage (1-5)', unit: 'score', better: 'higher' },
    physicalGrounding: { name: 'Physical Grounding (1-5)', unit: 'score', better: 'higher' },
    actionFeasibility: { name: 'Action Feasibility (1-5)', unit: 'score', better: 'higher' },
    predictionCorrectness: { name: 'Prediction Correctness (1-5)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.02910');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Evaluation summary across models/i.test(t.caption));
    if (!tbl) throw new Error('CreativityBench Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^(?:Model|Closed-Source|Open-Source)/i.test(raw) || isRefRow(raw)) continue;
      const goldCorrect = firstNum(r[1]);
      const entityCorrect = firstNum(r[2]);
      const constraintUse = firstNum(r[3]);
      const constraintEnv = firstNum(r[4]);
      const constraintRcpt = firstNum(r[5]);
      const physicalGrounding = firstNum(r[6]);
      const actionFeasibility = firstNum(r[7]);
      const predictionCorrectness = firstNum(r[8]);
      if (goldCorrect === undefined) continue;
      const mapped = MODEL_MAP[raw] ?? raw;
      rows.push({
        model: guardSnapshot(mapped),
        score: round(goldCorrect * 100, 2),
        metrics: {
          ...(entityCorrect !== undefined ? { entityCorrect: round(entityCorrect * 100, 2) } : {}),
          ...(constraintUse !== undefined ? { constraintUse } : {}),
          ...(constraintEnv !== undefined ? { constraintEnv } : {}),
          ...(constraintRcpt !== undefined ? { constraintRcpt } : {}),
          ...(physicalGrounding !== undefined ? { physicalGrounding } : {}),
          ...(actionFeasibility !== undefined ? { actionFeasibility } : {}),
          ...(predictionCorrectness !== undefined ? { predictionCorrectness } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
