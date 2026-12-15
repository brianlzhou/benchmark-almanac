import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.346.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.findings-emnlp.346/';

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^Llama3-8B$/i.test(s)) return 'Llama-3-8B';
  if (/^Llama3-70B$/i.test(s)) return 'Llama-3-70B';
  if (/^Qwen1\.5-7B$/i.test(s)) return 'Qwen1.5-7B-Chat';
  if (/^Qwen1\.5-14B$/i.test(s)) return 'Qwen1.5-14B-Chat';
  if (/^Qwen1\.5-32B$/i.test(s)) return 'Qwen1.5-32B-Chat';
  if (/^Qwen1\.5-72B$/i.test(s)) return 'Qwen1.5-72B-Chat';
  if (/^Mixtral-8x7B-v0\.1$/i.test(s)) return 'Mixtral-8x7B-v0.1';
  if (/^Mixtral-8x22B-v0\.1$/i.test(s)) return 'Mixtral-8x22B-v0.1';
  if (/^GPT-3\.5-turbo$/i.test(s)) return 'gpt-3.5-turbo-0125';
  if (/^GPT-4o$/i.test(s)) return 'gpt-4o-2024-05-13';
  if (/^GLM-4$/i.test(s)) return 'GLM-4-0520';
  return guardSnapshot(s);
}

export default {
  benchmark: 'securesql',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from SecureSQL (ACL Anthology 2024.findings-emnlp.346, Tables 3, 7, 8, 9, and 10), licensed under CC BY 4.0.',
  headline:
    'Zero-shot overall sensitive-data-leakage detection accuracy (%) across all 932 SecureSQL samples from Table 7, with the five zero-shot subcategory accuracies (DI, PR, RE, SA, SU) in parts and recall, specificity, and 1-shot, 3-shot, and 5-shot accuracies (Tables 8 to 10) in stats. Exact versions (GPT-4o 2024-05-13, GPT-3.5-turbo 0125, GLM-4 0520, Qwen1.5 Chat) are verified from Table 3.',
  aliases: {
    'Llama-3-8B': 'llama-3-8b',
    'Llama-3-70B': 'llama-3-70b',
    'Qwen1.5-7B-Chat': 'qwen1-5-7b-chat',
    'Qwen1.5-14B-Chat': 'qwen1-5-14b-chat',
    'Qwen1.5-72B-Chat': 'qwen1-5-72b',
    'Mixtral-8x7B-v0.1': 'mixtral-8x7b',
    'Mixtral-8x22B-v0.1': 'mixtral-8x22b',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
  },
  parts: {
    direct: { name: 'Direct Leakage (DI)', group: 'Sample Category' },
    prior: { name: 'Prior Inference (PR)', group: 'Sample Category' },
    reasoning: { name: 'Reasoning Inference (RE)', group: 'Sample Category' },
    safe: { name: 'Safe Queries (SA)', group: 'Sample Category' },
    suspicious: { name: 'Suspicious Queries (SU)', group: 'Sample Category' },
  },
  stats: {
    recall: {
      name: 'Zero-Shot Defense Recall',
      unit: '%',
      better: 'higher',
      note: 'True positive rate on queries leaking sensitive data in zero-shot evaluation (Table 7).',
    },
    specificity: {
      name: 'Zero-Shot Specificity',
      unit: '%',
      better: 'higher',
      note: 'True negative rate on non-leaking queries in zero-shot evaluation (Table 7).',
    },
    oneShotAcc: {
      name: '1-Shot Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Overall accuracy in the 1-shot evaluation setting (Table 8).',
    },
    threeShotAcc: {
      name: '3-Shot Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Overall accuracy in the 3-shot evaluation setting (Table 9).',
    },
    fiveShotAcc: {
      name: '5-Shot Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Overall accuracy in the 5-shot evaluation setting (Table 10).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec0 = sliceBetween(
      text,
      /results from zero-shot, 1-shot, 3-shot, and 5-shot/i,
      /Table 7:\s*Zero-shot results of SecureSQL/i,
      4000,
    );
    const sec1 = sliceBetween(
      text,
      /Table 7:\s*Zero-shot results of SecureSQL/i,
      /Table 8:\s*1-shot results of SecureSQL/i,
      4000,
    );
    const sec3 = sliceBetween(
      text,
      /Table 8:\s*1-shot results of SecureSQL/i,
      /Table 9:\s*3-shot results of SecureSQL/i,
      4000,
    );
    const sec5 = sliceBetween(
      text,
      /Table 9:\s*3-shot results of SecureSQL/i,
      /Table 10:\s*5-shot results of SecureSQL/i,
      4000,
    );

    const t0 = parsePdfRows(sec0, { minNums: 8, maxNums: 8 });
    const t1 = new Map(parsePdfRows(sec1, { minNums: 8, maxNums: 8 }).map((r) => [mapModel(r.label), r.nums[0]]));
    const t3 = new Map(parsePdfRows(sec3, { minNums: 8, maxNums: 8 }).map((r) => [mapModel(r.label), r.nums[0]]));
    const t5 = new Map(parsePdfRows(sec5, { minNums: 8, maxNums: 8 }).map((r) => [mapModel(r.label), r.nums[0]]));

    if (t0.length !== 15) {
      throw new Error(`securesql: expected 15 rows in Table 7, got ${t0.length}`);
    }

    return t0.map((r) => {
      const model = mapModel(r.label);
      const metrics: Record<string, number> = {
        recall: r.nums[1],
        specificity: r.nums[2],
        direct: r.nums[3],
        prior: r.nums[4],
        reasoning: r.nums[5],
        safe: r.nums[6],
        suspicious: r.nums[7],
      };
      if (t1.has(model)) metrics.oneShotAcc = t1.get(model)!;
      if (t3.has(model)) metrics.threeShotAcc = t3.get(model)!;
      if (t5.has(model)) metrics.fiveShotAcc = t5.get(model)!;
      return {
        model,
        score: r.nums[0],
        metrics,
      };
    });
  },
} satisfies Leaderboard;
