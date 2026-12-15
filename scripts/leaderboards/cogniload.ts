import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.18458';

function signedNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  return firstNum(raw.replace(/-\s+/g, '-'));
}

const T3_NAME_MAP: Record<string, string> = {
  'DS-R1-0528': 'DeepSeek-R1-0528',
  'DS-Llama-70B': 'DeepSeek-R1-Distill-Llama-70B',
  'DS-Qwen-32B': 'DeepSeek-R1-Distill-Qwen-32B',
  'DS-Qwen-7B': 'DeepSeek-R1-Distill-Qwen-7B',
  'DS-Qwen-1.5B': 'DeepSeek-R1-Distill-Qwen-1.5B',
};

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanLtxCell(raw);
  if (/^gpt-5-2025-08-07$/i.test(s)) return { model: 'GPT-5', setting: 'medium' };
  if (/^gpt-5-mini-2025-08-07$/i.test(s)) return { model: 'GPT-5-mini', setting: 'medium' };
  if (/^gpt-5-nano-2025-08-07$/i.test(s)) return { model: 'GPT-5-nano', setting: 'medium' };
  if (/^o3-2025-04-16$/i.test(s)) return { model: 'o3' };
  if (/^o4-mini-2025-04-16$/i.test(s)) return { model: 'o4-mini' };
  if (/^gemini-2\.5-pro$/i.test(s)) return { model: guardSnapshot('Gemini 2.5 Pro') };
  if (/^gemini-2\.5-flash$/i.test(s)) return { model: guardSnapshot('Gemini 2.5 Flash') };
  if (/^gemini-2\.5-flash-lite$/i.test(s)) return { model: guardSnapshot('Gemini 2.5 Flash-Lite') };
  if (/^Qwen3-30B-A3B$/i.test(s)) return { model: 'Qwen3-30B-A3B (snapshot unspecified)' };
  return { model: s };
}

export default {
  benchmark: 'cogniload',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CogniLoad (arXiv:${ARXIV}, Table 3 and Appendix Tables 1 and 2), licensed under CC BY 4.0.`,
  parts: {
    d1: { name: 'Difficulty d=1', group: 'Intrinsic Difficulty', unit: '%', better: 'higher' },
    d3: { name: 'Difficulty d=3', group: 'Intrinsic Difficulty', unit: '%', better: 'higher' },
    d5: { name: 'Difficulty d=5', group: 'Intrinsic Difficulty', unit: '%', better: 'higher' },
    d7: { name: 'Difficulty d=7', group: 'Intrinsic Difficulty', unit: '%', better: 'higher' },
    d10: { name: 'Difficulty d=10', group: 'Intrinsic Difficulty', unit: '%', better: 'higher' },
    n20: { name: 'Length N=20', group: 'Task Length', unit: '%', better: 'higher' },
    n50: { name: 'Length N=50', group: 'Task Length', unit: '%', better: 'higher' },
    n100: { name: 'Length N=100', group: 'Task Length', unit: '%', better: 'higher' },
    n250: { name: 'Length N=250', group: 'Task Length', unit: '%', better: 'higher' },
  },
  stats: {
    d1Samples: { name: 'Puzzles at difficulty d=1', unit: 'count' },
    d3Samples: { name: 'Puzzles at difficulty d=3', unit: 'count' },
    d5Samples: { name: 'Puzzles at difficulty d=5', unit: 'count' },
    d7Samples: { name: 'Puzzles at difficulty d=7', unit: 'count' },
    d10Samples: { name: 'Puzzles at difficulty d=10', unit: 'count' },
    n20Samples: { name: 'Puzzles of length N=20', unit: 'count' },
    n50Samples: { name: 'Puzzles of length N=50', unit: 'count' },
    n100Samples: { name: 'Puzzles of length N=100', unit: 'count' },
    n250Samples: { name: 'Puzzles of length N=250', unit: 'count' },
    ecl50: { name: 'ECL_50 Capacity Threshold', unit: 'score', better: 'higher' },
    id50: { name: 'ID_50 Difficulty Threshold', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall exact accuracy (%) across all CogniLoad puzzle configurations computed from sample and error counts in Appendix Tables 1 and 2 of CogniLoad (arXiv:2509.18458), with per-difficulty and per-length accuracies in parts and GLM 50% capacity thresholds (ECL_50, ID_50) from Table 3 in stats. Open-weight models use 14,000 puzzles and proprietary plus DeepSeek-R1-0528 use 1,400 puzzles over the same grid. GPT-5 models run at medium reasoning effort, and undated Gemini 2.5 and Qwen3-30B-A3B checkpoints are guarded.',
  aliases: {
    'GPT-5': 'gpt-5',
    'GPT-5-mini': 'gpt-5-mini',
    'GPT-5-nano': 'gpt-5-nano',
    'o3': 'o3',
    'o4-mini': 'o4-mini',
    'DeepSeek-R1-0528': 'deepseek-r1-may-2025',
    'DeepSeek-R1-Distill-Llama-70B': 'deepseek-r1-distill-llama-70b',
    'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
    'DeepSeek-R1-Distill-Qwen-7B': 'deepseek-r1-distill-qwen-7b',
    'DeepSeek-R1-Distill-Qwen-1.5B': 'deepseek-r1-distill-qwen-1-5b',
    'EXAONE-Deep-32B': 'exaone-deep-32b',
    'Phi-4-reasoning-plus': 'phi-4-reasoning-plus',
    'Phi-4-reasoning': 'phi-4-reasoning',
    'Phi-4-mini-reasoning': 'phi-4-mini-reasoning',
    'QwQ-32B': 'qwq-32b',
    'Qwen3-32B': 'qwen3-32b',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen3-1.7B': 'qwen3-1-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const tDiff = tables.find(
      (tbl) => /Error-type distribution by difficulty/i.test(tbl.caption),
    );
    const tLen = tables.find(
      (tbl) => /Error-type distribution by puzzle length/i.test(tbl.caption),
    );
    const tGlm = tables.find(
      (tbl) => /quadratic-.*GLM estimates/i.test(tbl.caption),
    );
    if (!tDiff || !tLen || !tGlm) throw new Error('cogniload: required tables not found');

    const glmMap = new Map<string, { ecl50: number; id50: number }>();
    for (const r of tGlm.rows.slice(1)) {
      if (r.length < 9) continue;
      const raw = cleanLtxCell(r[0]);
      const full = T3_NAME_MAP[raw] ?? raw;
      const ecl50 = signedNum(r[6]);
      const id50 = signedNum(r[8]);
      if (full && ecl50 !== undefined && id50 !== undefined) {
        glmMap.set(full, { ecl50, id50 });
      }
    }

    const byModel = new Map<string, { samples: number; errors: number; metrics: Record<string, number> }>();
    for (const r of tDiff.rows.slice(1)) {
      if (r.length < 9) continue;
      const name = cleanLtxCell(r[0]);
      const dim = cleanLtxCell(r[1]);
      const samples = firstNum(r[2]);
      const errs = r.slice(4, 9).map(firstNum);
      if (!name || samples === undefined || errs.some((x) => x === undefined)) continue;
      const errSum = (errs as number[]).reduce((a, b) => a + b, 0);
      const rec = byModel.get(name) ?? { samples: 0, errors: 0, metrics: {} };
      rec.samples += samples;
      rec.errors += errSum;
      rec.metrics[`d${dim}Samples`] = samples;
      rec.metrics[`d${dim}`] = round(((samples - errSum) / samples) * 100, 2);
      byModel.set(name, rec);
    }

    for (const r of tLen.rows.slice(1)) {
      if (r.length < 9) continue;
      const name = cleanLtxCell(r[0]);
      const dim = cleanLtxCell(r[1]);
      const samples = firstNum(r[2]);
      const errs = r.slice(4, 9).map(firstNum);
      if (!name || samples === undefined || errs.some((x) => x === undefined)) continue;
      const errSum = (errs as number[]).reduce((a, b) => a + b, 0);
      const rec = byModel.get(name);
      if (!rec) continue;
      rec.metrics[`n${dim}Samples`] = samples;
      rec.metrics[`n${dim}`] = round(((samples - errSum) / samples) * 100, 2);
    }

    const rows: LeaderboardRow[] = [];
    for (const [name, rec] of byModel) {
      const mapped = mapModel(name);
      const glm = glmMap.get(name);
      if (!glm) throw new Error(`cogniload: missing GLM stats for ${name}`);
      rows.push({
        model: mapped.model,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score: round(((rec.samples - rec.errors) / rec.samples) * 100, 2),
        metrics: {
          ...rec.metrics,
          ecl50: glm.ecl50,
          id50: glm.id50,
        },
      });
    }
    if (rows.length !== 22) throw new Error(`cogniload: expected 22 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
