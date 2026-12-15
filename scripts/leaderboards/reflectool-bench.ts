import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'GPT o1': 'o1',
  'GPT o4-mini': 'o4-mini',
  'GPT 5-mini': 'GPT-5-mini',
  'LLaMA3.1-8B-Instruct': 'Llama-3.1-8B-Instruct',
  'DeepSeek-R1-Qwen3-8B': 'DeepSeek-R1-0528-Qwen3-8B',
  'Qwen2.5-7B + ETO-style': 'Qwen2.5-7B-Instruct (ETO-style fine-tuned)',
};

function normModel(raw: string): string {
  return MODEL_MAP[raw] ?? guardSnapshot(raw);
}

const board: Leaderboard = {
  benchmark: 'reflectool-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.86/',
  feed: 'https://aclanthology.org/2026.findings-acl.86.pdf',
  terms: 'Tables 1, 2, 7, and 8 from the ReflecTool-Bench paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Unweighted mean of Critique and Self-Reflection Detect and Correct Average (%) across all 10 domains from Tables 1, 2, 7, and 8.',
  parts: {
    critique: { name: 'Critique (Detect and Correct Avg)', group: 'Task' },
    selfReflection: { name: 'Self-Reflection (Detect and Correct Avg)', group: 'Task' },
  },
  stats: {
    critiqueDetect: { name: 'Critique Error Detection', unit: '%', better: 'higher' },
    critiqueCorrect: { name: 'Critique Correction Accuracy', unit: '%', better: 'higher' },
    critiqueClass: { name: 'Critique Error Classification', unit: '%', better: 'higher' },
    critiqueRationale: { name: 'Critique Rationale Quality', unit: 'score', better: 'higher', note: 'Average 1 to 5 explanation quality score on the Critique task.' },
    selfDetect: { name: 'Self-Reflection Error Detection', unit: '%', better: 'higher' },
    selfCorrect: { name: 'Self-Reflection Correction Accuracy', unit: '%', better: 'higher' },
    selfRationale: { name: 'Self-Reflection Rationale Quality', unit: 'score', better: 'higher', note: 'Average 1 to 5 explanation quality score on the Self-Reflection task.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t1 = sliceBetween(text, /Error Detect\.\s+Correction\s+Error Class\.\s+Reasoning/, /Table\s+1:\s*Overall results/, 6000);
    const t2 = sliceBetween(text, /Table\s+1:\s*Overall results[\s\S]*?Error Detect\.\s+Correction/, /Table\s+2:\s*Overall results/, 6000);
    const t7 = sliceBetween(text, /Error Detect\s+Correction\s+Detect & Correct\s+Error Class/, /Table\s+7:\s*Results of tool-specialized/, 3000);
    const t8 = sliceBetween(text, /Table\s+7:\s*Results of tool-specialized[\s\S]*?Error Detect\s+Correction\s+Overall/, /Table\s+8:\s*Results of tool-specialized/, 3000);

    const critMain = parsePdfRows(t1, { minNums: 13, maxNums: 13 });
    const selfMain = parsePdfRows(t2, { minNums: 10, maxNums: 10 });
    const critSpec = parsePdfRows(t7, { minNums: 5, maxNums: 5 });
    const selfSpec = parsePdfRows(t8, { minNums: 4, maxNums: 4 });

    const selfMainMap = new Map(selfMain.map((r) => [normModel(r.label), r.nums]));
    const selfSpecMap = new Map(selfSpec.map((r) => [normModel(r.label), r.nums]));

    const out: LeaderboardRow[] = [];
    for (const r of critMain) {
      const model = normModel(r.label);
      const s = selfMainMap.get(model);
      if (!s) continue;
      const critique = r.nums[6];
      const selfReflection = s[6];
      out.push({
        model,
        score: round((critique + selfReflection) / 2, 2),
        metrics: {
          critique,
          selfReflection,
          critiqueDetect: r.nums[2],
          critiqueCorrect: r.nums[5],
          critiqueClass: r.nums[9],
          critiqueRationale: r.nums[12],
          selfDetect: s[2],
          selfCorrect: s[5],
          selfRationale: s[9],
        },
      });
    }
    for (const r of critSpec) {
      const model = normModel(r.label);
      const s = selfSpecMap.get(model);
      if (!s) continue;
      const critique = r.nums[2];
      const selfReflection = s[2];
      out.push({
        model,
        score: round((critique + selfReflection) / 2, 2),
        metrics: {
          critique,
          selfReflection,
          critiqueDetect: r.nums[0],
          critiqueCorrect: r.nums[1],
          critiqueClass: r.nums[3],
          critiqueRationale: r.nums[4],
          selfDetect: s[0],
          selfCorrect: s[1],
          selfRationale: s[3],
        },
      });
    }
    if (out.length < 12) throw new Error(`reflectool-bench: expected 15 rows, got ${out.length}`);
    return out;
  },
};

export default board;
