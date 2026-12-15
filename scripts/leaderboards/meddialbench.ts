import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'gpt-5.4': { model: 'GPT-5.4' },
  claude: { model: 'Claude Opus 4.6' },
  'claude opus 4.6': { model: 'Claude Opus 4.6' },
  deepseek: { model: 'DeepSeek-V3.2' },
  'deepseek v3.2': { model: 'DeepSeek-V3.2' },
  gemini: { model: 'Gemini 3.1 Pro', setting: 'high' },
  'gemini 3.1 pro': { model: 'Gemini 3.1 Pro', setting: 'high' },
  qwen: { model: 'Qwen3.5-Plus' },
  'qwen 3.5 plus': { model: 'Qwen3.5-Plus' },
};

const board: Leaderboard = {
  benchmark: 'meddialbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.06846',
  feed: 'https://arxiv.org/html/2604.06846',
  terms: 'Tables 2 and 9 from the MedDialBench paper (arXiv:2604.06846, CC BY 4.0).',
  headline: 'Mean diagnostic accuracy (%) averaged across all 17 patient-communication configurations (baseline, 10 single-dimension perturbations, and 6 multi-dimension combinations) over 85 clinical cases.',
  parts: {
    baseline: 'Baseline (cooperative)',
    singleDim: 'Single-Dimension Mean',
    multiDim: 'Multi-Dimension Combo Mean',
  },
  stats: {
    fabricating: { name: 'Fabricating Accuracy', unit: '%', better: 'higher' },
    baselineTurns: { name: 'Baseline Turns', unit: 'count', better: 'lower' },
    baselineCoverage: { name: 'Baseline Fact Coverage', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.06846');
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /Baseline performance/i.test(x.caption));
    const t9 = tables.find((x) => /Table\s+9\b/i.test(x.caption) && /Diagnostic accuracy.*all 17 configurations/i.test(x.caption));
    if (!t9) throw new Error('MedDialBench Table 9 not found');

    const baseMeta = new Map<string, { turns?: number; cov?: number }>();
    if (t2) {
      for (const r of t2.rows.slice(1)) {
        const raw = r[0]?.trim().toLowerCase() ?? '';
        const mapped = MODEL_MAP[raw];
        if (!mapped) continue;
        const turns = firstNum(r[2]);
        const cov = firstNum(r[3]);
        baseMeta.set(mapped.model.toLowerCase(), { turns, cov: cov !== undefined ? round(cov * 100, 1) : undefined });
      }
    }

    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const rows: LeaderboardRow[] = [];
    for (const r of t9.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const mapped = MODEL_MAP[raw.toLowerCase()];
      if (!mapped) continue;
      const vals = r.slice(1, 18).map((c) => firstNum(c));
      if (vals.length !== 17 || vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const bl = nums[0];
      const singles = nums.slice(1, 11);
      const combos = nums.slice(11, 17);
      const fabricating = nums[6];
      const meta = baseMeta.get(mapped.model.toLowerCase());
      rows.push({
        model: mapped.model,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score: round(avg(nums), 2),
        metrics: {
          baseline: bl,
          singleDim: round(avg(singles), 2),
          multiDim: round(avg(combos), 2),
          fabricating,
          ...(meta?.turns !== undefined ? { baselineTurns: meta.turns } : {}),
          ...(meta?.cov !== undefined ? { baselineCoverage: meta.cov } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
