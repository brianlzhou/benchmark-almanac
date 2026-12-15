import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.11928';

const MODEL_MAP: Record<string, string> = {
  'o4-mini (openai)': 'o4-mini',
  'deepseek-r1-distill-14b': 'DeepSeek-R1-Distill-Qwen-14B',
};

function parseValPmPct(cell: string | undefined): { val: number; hw?: number } | undefined {
  if (!cell) return undefined;
  const val = firstNum(cell);
  if (val === undefined) return undefined;
  const pm = cell.match(/±\s*([0-9.]+)/);
  const hw = pm ? Number(pm[1]) : undefined;
  return {
    val: round(val * 100, 2),
    ...(hw !== undefined && Number.isFinite(hw) ? { hw: round(hw * 100, 2) } : {}),
  };
}

const board: Leaderboard = {
  benchmark: 'robustbench-tc',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 sample-weighted perturbed tool-calling accuracy (Pert. Acc. %, scaled from [0, 1]) across 22 deployment perturbation types, paired with unperturbed Clean accuracy and per-component accuracy drops.',
  stats: {
    cleanAcc: { name: 'Clean Accuracy', unit: '%', better: 'higher' },
    dropObs: { name: 'Observation Drop', unit: '%', better: 'lower' },
    dropAct: { name: 'Action-Space Drop', unit: '%', better: 'lower' },
    dropRew: { name: 'Reward-Metadata Drop', unit: '%', better: 'lower' },
    dropTrn: { name: 'Transition-Dynamics Drop', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s*2:/i.test(t.caption.trim()));
    if (!t2) throw new Error('robustbench-tc: Table 2 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const pert = parseValPmPct(r[2]);
      if (!pert) continue;

      const model = MODEL_MAP[raw.toLowerCase()] ?? raw.replace(/\s*\(ours\)$/i, '').trim();
      const metrics: Record<string, number> = {};
      const clean = firstNum(r[1]);
      const dObs = firstNum(r[3]);
      const dAct = firstNum(r[4]);
      const dRew = firstNum(r[5]);
      const dTrn = firstNum(r[6]);
      if (clean !== undefined) metrics.cleanAcc = round(clean * 100, 2);
      if (dObs !== undefined) metrics.dropObs = round(dObs * 100, 2);
      if (dAct !== undefined) metrics.dropAct = round(dAct * 100, 2);
      if (dRew !== undefined) metrics.dropRew = round(dRew * 100, 2);
      if (dTrn !== undefined) metrics.dropTrn = round(dTrn * 100, 2);

      out.push({
        model,
        score: pert.val,
        ...(pert.hw !== undefined ? { low: round(pert.val - pert.hw, 2), high: round(pert.val + pert.hw, 2) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
