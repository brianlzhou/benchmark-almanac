import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.eacl-industry.63.pdf';

// Section 5 explicitly names all five models: Llama-3.1-8B-Instruct, Llama-3.3-70B-Instruct,
// Qwen2.5-32B-Instruct, DeepSeek-R1-Distill-Qwen-32B, and GPT-4o (snapshot unspecified).
const MODELS_IN_ORDER = [
  'Llama-3.1-8B-Instruct',
  'Llama-3.3-70B-Instruct',
  'Qwen2.5-32B-Instruct',
  'DeepSeek-R1-Distill-Qwen-32B',
  'GPT-4o',
];

function extract18Nums(line: string): number[] | null {
  const m = line.match(/((?:\d+\.\d+)(?:\s+\d+\.\d+){17})\s*$/);
  if (!m) return null;
  return m[1].trim().split(/\s+/).map(Number);
}

const board: Leaderboard = {
  benchmark: 'arqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.eacl-industry.63/',
  feed: FEED,
  terms: 'Tables 6 and 9 from the ARQA EACL 2026 Industry Track paper (2026.eacl-industry.63, ACL Anthology, CC BY 4.0).',
  headline: 'Mean primary answer score (%) averaged across Lookup VU-EM, Arithmetic Recompute Accuracy, and Insight Claim F1 under single-pass S1 (Base Structured, Table 6) and multi-agent S3 (Planner-Solver-Verifier harness, Table 9) setups, with per-family scores in parts and evidence grounding F1 in stats.',
  harnesses: 'system',
  parts: {
    lookupVuEm: { name: 'Lookup VU-EM', unit: '%' },
    arithmeticAcc: { name: 'Arithmetic Recompute Accuracy', unit: '%' },
    insightClaimF1: { name: 'Insight Claim F1', unit: '%' },
  },
  stats: {
    lookupCellEviF1: { name: 'Lookup Cell Evidence F1', unit: '%', better: 'higher' },
    lookupSemF1: { name: 'Lookup Semantic F1', unit: '%', better: 'higher' },
    arithmeticEviF1: { name: 'Arithmetic Evidence F1', unit: '%', better: 'higher' },
    insightSemF1: { name: 'Insight Semantic F1', unit: '%', better: 'higher' },
    insightEviF1: { name: 'Insight Evidence F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    // Table 6: extract S1 rows only (skip S2, which Section 5.1 identifies as oracle routing).
    const t6 = sliceBetween(
      text,
      /VU-EM↑\s+Cell Evi\. F1↑/,
      /Table 6:\s*Results on ARQA benchmark/,
      4000,
    );
    const s1Lines: number[][] = [];
    for (const line of t6.split(/\r?\n/)) {
      if (!/\bS1\b/.test(line)) continue;
      const nums = extract18Nums(line);
      if (nums) s1Lines.push(nums);
    }
    if (s1Lines.length !== 5) throw new Error('ARQA Table 6 S1 parse incomplete: ' + s1Lines.length);

    // Table 9: S3 Planner-Solver-Verifier setup (autonomous routing, no oracle).
    const t9 = sliceBetween(
      text,
      /Model\s+Setup\s+Lookup\s+Arithmetic\s+Insight/,
      /Table 9:\s*Results for all models under the S3 setup only/,
      2500,
    );
    const s3Lines: number[][] = [];
    for (const line of t9.split(/\r?\n/)) {
      if (!/\bS3\b/.test(line)) continue;
      const nums = extract18Nums(line);
      if (nums) s3Lines.push(nums);
    }
    if (s3Lines.length !== 5) throw new Error('ARQA Table 9 S3 parse incomplete: ' + s3Lines.length);

    const rows: LeaderboardRow[] = [];
    const emit = (model: string, harness: string | undefined, nums: number[]) => {
      // Base indices: even (0,2,4,6,8,10,12,14,16); FS+CoT indices: odd (1,3,5,7,9,11,13,15,17)
      for (const [offset, setting] of [
        [0, 'zero-shot'],
        [1, 'few-shot CoT'],
      ] as const) {
        const lookupVuEm = round(nums[0 + offset] * 100, 1);
        const lookupCellEviF1 = round(nums[2 + offset] * 100, 1);
        const lookupSemF1 = round(nums[4 + offset] * 100, 1);
        const arithmeticAcc = round(nums[8 + offset] * 100, 1);
        const arithmeticEviF1 = round(nums[10 + offset] * 100, 1);
        const insightSemF1 = round(nums[12 + offset] * 100, 1);
        const insightClaimF1 = round(nums[14 + offset] * 100, 1);
        const insightEviF1 = round(nums[16 + offset] * 100, 1);
        rows.push({
          model: guardSnapshot(model),
          setting,
          ...(harness ? { harness } : {}),
          score: round((lookupVuEm + arithmeticAcc + insightClaimF1) / 3, 2),
          metrics: {
            lookupVuEm,
            arithmeticAcc,
            insightClaimF1,
            lookupCellEviF1,
            lookupSemF1,
            arithmeticEviF1,
            insightSemF1,
            insightEviF1,
          },
        });
      }
    };

    for (let i = 0; i < 5; i++) {
      emit(MODELS_IN_ORDER[i], undefined, s1Lines[i]);
      emit(MODELS_IN_ORDER[i], 'Planner-Solver-Verifier', s3Lines[i]);
    }
    return rows;
  },
};

export default board;
