import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.emnlp-main.878.pdf';

// Section 4.1 explicitly pins Claude 3.5 sonnet-20240620.
// GPT-4o, GPT-4o-mini, and Deepseek-V3 lack snapshot dates in the paper and remain guarded.
const MODEL_MAP: Record<string, string> = {
  'Claude 3.5 sonnet': 'claude-3-5-sonnet-20240620',
  'Llama-3.1-8B-instruct': 'Llama-3.1-8B-Instruct',
  'Llama-3.1-70B-instruct': 'Llama-3.1-70B-Instruct',
  'Llama-3.1-405B-instruct': 'Llama 3.1-405B',
};

// Dataset split counts from Table 2: 741 Single-Error + 376 Multi-Error = 1,117 total examples.
const N_SINGLE = 741;
const N_MULTI = 376;
const N_TOTAL = N_SINGLE + N_MULTI;

const board: Leaderboard = {
  benchmark: 'dsdbench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.878/',
  feed: FEED,
  terms: 'Table 3 from the DSDBench EMNLP 2025 paper (2025.emnlp-main.878, ACL Anthology, CC BY 4.0).',
  headline: 'Sample-weighted overall debugging accuracy (%) averaged across Cause Line, Effect Line, Error Type, and Error Message over all 1,117 examples (741 single-bug, 376 multi-bug) from Table 3, with subtask and split accuracies in parts.',
  parts: {
    causeLine: { name: 'Cause Line', group: 'Subtask' },
    effectLine: { name: 'Effect Line', group: 'Subtask' },
    errorType: { name: 'Error Type', group: 'Subtask' },
    errorMessage: { name: 'Error Message', group: 'Subtask' },
    singleBug: { name: 'Single-Bug Mean', group: 'Split' },
    multiBug: { name: 'Multi-Bug Mean', group: 'Split' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Cause Line\s+Effect Line\s+Error Type\s+Error Message/,
      /Table 3:\s*Overall evaluation results of LLMs on DSDBench/,
      3500,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.trim().match(/^(.+?)\s+((?:\d+\.\d+\s+){7}\d+\.\d+)$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (!label || isRefRow(label)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 8 || nums.some((n) => !Number.isFinite(n))) continue;
      const causeLine = round((nums[0] * N_SINGLE + nums[1] * N_MULTI) / N_TOTAL, 2);
      const effectLine = round((nums[2] * N_SINGLE + nums[3] * N_MULTI) / N_TOTAL, 2);
      const errorType = round((nums[4] * N_SINGLE + nums[5] * N_MULTI) / N_TOTAL, 2);
      const errorMessage = round((nums[6] * N_SINGLE + nums[7] * N_MULTI) / N_TOTAL, 2);
      const singleBug = round((nums[0] + nums[2] + nums[4] + nums[6]) / 4, 2);
      const multiBug = round((nums[1] + nums[3] + nums[5] + nums[7]) / 4, 2);
      const score = round((causeLine + effectLine + errorType + errorMessage) / 4, 2);
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score,
        metrics: {
          causeLine,
          effectLine,
          errorType,
          errorMessage,
          singleBug,
          multiBug,
        },
      });
    }
    if (rows.length < 10) throw new Error(`dsdbench: expected 10 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
