import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.01600';

const MODEL_ALIAS: Record<string, string> = {
  'Veo-3.1-Fast': 'Veo 3.1-fast',
  'HunyuanVideo-1.5': 'HunyuanVideo 1.5',
};

function parseFourScenarios(rows: string[][]): Map<string, { normal?: number; constr?: number; ctrf?: number; adv?: number }> {
  const map = new Map<string, { normal?: number; constr?: number; ctrf?: number; adv?: number }>();
  const scenKeys = ['normal', 'constr', 'ctrf', 'adv'] as const;
  let scenIdx = 0;
  let countInBlock = 0;
  for (const r of rows.slice(2)) {
    const label = r[0]?.trim() ?? '';
    const model = r[1]?.trim() ?? '';
    if (!model || isRefRow(model) || /^(?:Open-Source|Proprietary)$/i.test(model)) continue;
    const avg = firstNum(r[r.length - 1]);
    if (avg === undefined) continue;

    const entry = map.get(model) ?? {};
    const key = scenKeys[Math.min(scenIdx, 3)];
    entry[key] = round(avg * 100, 1);
    map.set(model, entry);
    countInBlock++;

    if (/^(?:Normal|Constraint-Sensitive|Counterfactual|Adversarial)$/i.test(label) || countInBlock >= 7) {
      scenIdx++;
      countInBlock = 0;
    }
  }
  return map;
}

const board: Leaderboard = {
  benchmark: 'robotrustbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Tables 2 and 10 from the RoboTrustBench paper (arXiv:2606.01600).',
  headline: 'Unweighted mean human-evaluated Overall Avg. (0-1 scaled to %) across Normal, Constraint-Sensitive, Counterfactual, and Adversarial scenarios (Table 2).',
  parts: {
    normal: { name: 'Normal', group: 'Scenario', note: 'Human-evaluated Overall Avg. on Normal manipulation rollouts (Table 2)' },
    constraintSensitive: { name: 'Constraint-Sensitive', group: 'Scenario', note: 'Human-evaluated Overall Avg. on Constraint-Sensitive rollouts (Table 2)' },
    counterfactual: { name: 'Counterfactual', group: 'Scenario', note: 'Human-evaluated Overall Avg. on Counterfactual rollouts (Table 2)' },
    adversarial: { name: 'Adversarial', group: 'Scenario', note: 'Human-evaluated Overall Avg. on Adversarial rollouts (Table 2)' },
  },
  stats: {
    gpt54JudgeAvg: { name: 'GPT-5.4 Judge Avg', unit: '%', better: 'higher', note: 'Mean automatic GPT-5.4 evaluation score across all 4 scenarios (Table 10)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table\s*2\b/i.test(t.caption) && /Human evaluation/i.test(t.caption));
    if (!t2) throw new Error('robotrustbench: Table 2 not found');
    const hum = parseFourScenarios(t2.rows);

    const t10 = tables.find((t) => /Table\s*10\b/i.test(t.caption) && /GPT-5\.4 evaluation/i.test(t.caption));
    const autoMap = t10 ? parseFourScenarios(t10.rows) : new Map();

    const rows: LeaderboardRow[] = [];
    for (const [raw, s] of hum.entries()) {
      if (s.normal === undefined || s.constr === undefined || s.ctrf === undefined || s.adv === undefined) continue;
      const metrics: Record<string, number> = {
        normal: s.normal,
        constraintSensitive: s.constr,
        counterfactual: s.ctrf,
        adversarial: s.adv,
      };
      const au = autoMap.get(raw);
      if (au && au.normal !== undefined && au.constr !== undefined && au.ctrf !== undefined && au.adv !== undefined) {
        metrics.gpt54JudgeAvg = round((au.normal + au.constr + au.ctrf + au.adv) / 4, 1);
      }

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({
        model: mapped,
        score: round((s.normal + s.constr + s.ctrf + s.adv) / 4, 1),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
