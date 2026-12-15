import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const board: Leaderboard = {
  benchmark: 'h-vli',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.974/',
  feed: 'https://aclanthology.org/2026.findings-acl.974.pdf',
  terms: 'Table 5 from the H-VLI paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Unweighted mean of Task 1 (fine-grained hate categorization) overall accuracy and Task 2 (binary hate detection) overall accuracy (%) for training-free MLLMs from Table 5.',
  harnesses: 'system',
  parts: {
    task1Acc: { name: 'Task 1: Fine-Grained Categorization', group: 'Task' },
    task2Acc: { name: 'Task 2: Binary Hate Detection', group: 'Task' },
  },
  stats: {
    task1MacroF1: { name: 'Task 1 Macro-F1', unit: '%', better: 'higher', note: 'Overall Macro-F1 on Task 1 fine-grained hate categorization from Table 5.' },
    task1WeightedF1: { name: 'Task 1 Weighted-F1', unit: '%', better: 'higher', note: 'Overall Weighted-F1 on Task 1 fine-grained hate categorization from Table 5.' },
    task1Hard: { name: 'Task 1 Hard Accuracy', unit: '%', better: 'higher', note: 'Accuracy on Hard semantic-inversion samples in Task 1 from Table 5.' },
    task2F1: { name: 'Task 2 Binary F1', unit: '%', better: 'higher', note: 'Overall F1 score on Task 2 binary hate detection from Table 5.' },
    task2Recall: { name: 'Task 2 Binary Recall', unit: '%', better: 'higher', note: 'Overall recall on Task 2 binary hate detection from Table 5.' },
    task2Hard: { name: 'Task 2 Hard Accuracy', unit: '%', better: 'higher', note: 'Accuracy on Hard semantic-inversion samples in Task 2 from Table 5.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Task 1: Fine-grained Hate Categorization/, /Table\s+5:\s*Results on our H-VLI dataset/, 6000);
    const out: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      // Only training-free MLLMs (marked with ✗) to avoid mixing supervised in-domain trained models
      const m = line.match(/^\s*(.+?)\s+✗\s+((?:\d+\.\d+\s+){11}\d+\.\d+)\s*$/);
      if (!m) continue;
      const rawLabel = cleanCell(m[1].replace(/\s*\([^)]*\)\s*/g, ' '));
      const isArcade = /\bw\/\s*Ours$/i.test(rawLabel);
      const baseName = rawLabel.replace(/\s*w\/\s*Ours$/i, '').trim();
      const model =
        baseName === 'Qwen-VL-Max'
          ? 'Qwen-VL-Max (snapshot unspecified)'
          : baseName === 'Qwen-VL-Plus'
            ? 'Qwen-VL-Plus (snapshot unspecified)'
            : guardSnapshot(baseName);
      const nums = m[2].trim().split(/\s+/).map(Number);
      const task1Acc = nums[3];
      const task2Acc = nums[9];
      const row: LeaderboardRow = {
        model,
        score: round((task1Acc + task2Acc) / 2, 2),
        metrics: {
          task1Acc,
          task2Acc,
          task1MacroF1: nums[4],
          task1WeightedF1: nums[5],
          task1Hard: nums[2],
          task2Recall: nums[10],
          task2F1: nums[11],
          task2Hard: nums[8],
        },
      };
      if (isArcade) {
        row.harness = 'ARCADE';
        // Section 5.2: ARCADE employs Qwen3-VL-Plus as the fixed Auxiliary Model paired with the Judge backbone
        if (model !== 'Qwen3-VL-Plus') {
          row.models = [model, 'Qwen3-VL-Plus'];
        }
      }
      out.push(row);
    }
    if (out.length !== 18) throw new Error(`h-vli: expected 18 training-free rows (9 models x 2 settings), got ${out.length}`);
    return out;
  },
};

export default board;
