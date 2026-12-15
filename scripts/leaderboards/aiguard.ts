import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.643.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-acl.643/';

export default {
  benchmark: 'aiguard',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from AIGuard (ACL 2025 Findings, Table 3), licensed under CC BY 4.0.`,
  parts: {
    abnormal_body_f1: { name: 'Abnormal Body F1', unit: '%', better: 'higher' },
    physical_laws_f1: { name: 'Physical Laws F1', unit: '%', better: 'higher' },
    illogical_context_f1: { name: 'Illogical Context F1', unit: '%', better: 'higher' },
    harmful_msg_f1: { name: 'Harmful Message F1', unit: '%', better: 'higher' },
    overall_recall: { name: 'Overall Recall', unit: '%', better: 'higher' },
    overall_precision: { name: 'Overall Precision', unit: '%', better: 'higher' },
  },
  headline:
    'Overall risk detection F1 (%) across all four e-commerce AIGC risk categories from Table 3 of the AIGuard paper (ACL 2025 Findings). LoRA fine-tuned Qwen2-VL-7B (sft) is kept separate from zero-shot Qwen2-VL-7B. Undated GPT-4o checkpoint is guarded.',
  aliases: {
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'GLM-4V-9B': 'glm-4v-9b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+Params\s+Abnormal Body/i, /Table 3:\s*Performance comparison of different methods/i, 4000);
    const rows = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+(?:\d+(?:\.\d+)?[MB]|-)\s+((?:\d+(?:\.\d+)?\s+){14}\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const label = m[1].trim();
      if (/^(?:Model|Params|R\b)/i.test(label)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 15) continue;
      const model = /^Ours$/i.test(label) ? 'AIGuard (Ours)' : guardSnapshot(label);
      rows.push({
        model,
        score: nums[14],
        metrics: {
          abnormal_body_f1: nums[2],
          physical_laws_f1: nums[5],
          illogical_context_f1: nums[8],
          harmful_msg_f1: nums[11],
          overall_recall: nums[12],
          overall_precision: nums[13],
        },
      });
    }
    if (rows.length < 10) throw new Error(`aiguard: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
