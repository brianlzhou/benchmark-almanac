import { cleanCell, pdfText, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2510.08936';
const PAPER_URL = 'https://arxiv.org/abs/2510.08936';

export default {
  benchmark: 'ro-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Ro-Bench (arXiv:2510.08936, Table 1).',
  parts: {
    originAvg: { name: 'Original Video Avg', group: 'Condition', unit: '%', better: 'higher' },
    actionEdit: { name: 'Action (Edit)', group: 'Task Edit', unit: '%', better: 'higher' },
    objectEdit: { name: 'Object (Edit)', group: 'Task Edit', unit: '%', better: 'higher' },
    sceneEdit: { name: 'Scene (Edit)', group: 'Task Edit', unit: '%', better: 'higher' },
    colorEdit: { name: 'Color (Edit)', group: 'Task Edit', unit: '%', better: 'higher' },
  },
  stats: {
    avgDrop: { name: 'Average Accuracy Drop', unit: '%', better: 'higher' },
  },
  headline:
    'Average test accuracy (%) on edited counterfactual videos across all four Ro-Bench tasks in Table 1 of the Ro-Bench paper (arXiv:2510.08936), with original-video average and per-task edited accuracy in parts and average drop in stats. Higher is better. Fine-tuned LLaVA-Nextori and LLaVA-NextRo variants are kept separate.',
  aliases: {
    VideoLLaMA2: 'videollama2-7b',
    VideoLLaMA3: 'videollama3-7b',
    'mPLUG-Owl3': 'mplug-owl3-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /VideoChat\s*\[1\]/i,
      /Table 1\.\s*Evaluation results on Ro-Bench/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe =
      /^\s*([A-Za-z][A-Za-z0-9\-]+)(?:\s*\[\d+\])?\s+(?:Vicuna-7B|Mistral-7B|Qwen2\.5-7B|Qwen2-7B)\s+((?:-?\d+\.\d+\s+){14}-?\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const model = cleanCell(m[1]);
      if (/^Overall$/i.test(model)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 15) continue;
      rows.push({
        model,
        score: nums[13],
        metrics: {
          originAvg: nums[12],
          actionEdit: nums[1],
          objectEdit: nums[4],
          sceneEdit: nums[7],
          colorEdit: nums[10],
          avgDrop: nums[14],
        },
      });
    }
    if (rows.length !== 10) throw new Error(`ro-bench: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
