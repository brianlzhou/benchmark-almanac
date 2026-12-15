import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

interface ModelSpec {
  model: string;
  setting?: string;
}

// Exact model configurations from Appendix B of the paper
const TABLE2_MODELS: ModelSpec[] = [
  { model: 'Gemini 2.5 Pro (snapshot unspecified)' },
  { model: 'GPT-4.1 mini' },
  { model: 'GPT-4o (snapshot unspecified)' },
  { model: 'Qwen3-235B-A22B', setting: 'non-thinking' },
  { model: 'DeepSeek-R1 (snapshot unspecified)' },
  { model: 'GPT-4.1' },
  { model: 'GPT-5.2', setting: 'minimal' },
  { model: 'GPT-5.2', setting: 'thinking' },
];

const TABLE16_MODELS: ModelSpec[] = [
  { model: 'Qwen3.5 (size unspecified)' },
  { model: 'Gemini 3 Pro' },
  { model: 'GPT-5.5', setting: 'minimal' },
  { model: 'GPT-5.5', setting: 'thinking' },
];

function extractHitLines(sec: string, expectedCols: number): number[][] {
  const out: number[][] = [];
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(/Hit@[15]\s+((?:\d+\.\d+\s*){4,})/);
    if (!m) continue;
    const nums = [...m[1].matchAll(/\d+\.\d+/g)].map((x) => Number(x[0]));
    if (nums.length >= expectedCols) out.push(nums.slice(0, expectedCols));
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'apeb',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.315/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.315.pdf',
  terms: 'Tables 2 and 16 from the APeB paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Intent-query Hit@1 accuracy on APeB hard-candidate personalized product recommendation across standalone single-prompt models and multi-step agent workflows.',
  harnesses: 'system',
  stats: {
    intentHit5: { name: 'Intent Hit@5', unit: '%', better: 'higher' },
    refinedHit1: { name: 'Refined Hit@1', unit: '%', better: 'higher' },
    refinedHit5: { name: 'Refined Hit@5', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec2 = sliceBetween(text, /Query\s+Method\s+Metric\s*\(%\)\s+Gemini/, /Table\s+2:\s*Hit@1\/5 performance/, 5000);
    const sec16 = sliceBetween(text, /Query\s+Method\s+Metric\s*\(%\)\s+Qwen3\.5/, /Table\s+16:\s*Additional model-family/, 4000);

    // Table 2 has 12 Hit@1/5 lines: Intent (SP, ReAct, Deerflow, VQRA) x2 + Refined (SP, ReAct) x2
    const t2 = extractHitLines(sec2, 8);
    if (t2.length !== 12) throw new Error(`APeB Table 2 expected 12 Hit lines, got ${t2.length}`);

    // Table 16 has 8 Hit@1/5 lines: Intent (SP, ReAct) x2 + Refined (SP, ReAct) x2
    const t16 = extractHitLines(sec16, 4);
    if (t16.length !== 8) throw new Error(`APeB Table 16 expected 8 Hit lines, got ${t16.length}`);

    const rows: LeaderboardRow[] = [];

    const addWorkflow = (
      specs: ModelSpec[],
      harness: string | undefined,
      intentH1: number[],
      intentH5: number[],
      refinedH1?: number[],
      refinedH5?: number[],
      cascadeHelper?: string,
    ) => {
      specs.forEach((spec, idx) => {
        const metrics: Record<string, number> = { intentHit5: intentH5[idx] };
        if (refinedH1) metrics.refinedHit1 = refinedH1[idx];
        if (refinedH5) metrics.refinedHit5 = refinedH5[idx];
        const row: LeaderboardRow = {
          model: spec.model,
          score: intentH1[idx],
          metrics,
        };
        if (spec.setting) row.setting = spec.setting;
        if (harness) row.harness = harness;
        if (cascadeHelper && spec.model !== cascadeHelper) {
          row.models = [spec.model, cascadeHelper];
        }
        rows.push(row);
      });
    };

    // Table 2: Single-Prompt (0,1; ref 8,9), ReAct (2,3; ref 10,11), Deerflow (4,5), VQRA (6,7)
    addWorkflow(TABLE2_MODELS, undefined, t2[0], t2[1], t2[8], t2[9]);
    addWorkflow(TABLE2_MODELS, 'ReAct', t2[2], t2[3], t2[10], t2[11]);
    addWorkflow(TABLE2_MODELS, 'Deerflow', t2[4], t2[5]);
    addWorkflow(TABLE2_MODELS, 'VQRA', t2[6], t2[7], undefined, undefined, 'GPT-4.1');

    // Table 16: Single-Prompt (0,1; ref 4,5), ReAct (2,3; ref 6,7)
    addWorkflow(TABLE16_MODELS, undefined, t16[0], t16[1], t16[4], t16[5]);
    addWorkflow(TABLE16_MODELS, 'ReAct', t16[2], t16[3], t16[6], t16[7]);

    return rows;
  },
};

export default board;
