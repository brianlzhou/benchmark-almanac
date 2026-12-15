import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.2141.pdf';

// gemini-2.5-pro and gpt-4o have no snapshot date specified in the paper and remain guarded via guardSnapshot.
const MODEL_MAP: Record<string, string> = {
  'gemini-3.1-pro-preview': 'gemini-3.1-pro-preview',
  'claude-sonnet-4-6': 'Claude Sonnet 4.6',
  'gpt-5.4': 'GPT-5.4',
  'qwen3-max': 'Qwen3-Max',
  'glm-5': 'GLM-5',
  'deepseek-v4-pro': 'DeepSeek-V4-Pro',
  'qwen3.5-122b': 'Qwen3.5-122B-A10B',
  'deepseek-v4-flash': 'DeepSeek-V4-Flash',
  'llama-3.1-70b': 'Llama-3.1-70B-Instruct',
  'qwen3-32b': 'Qwen3-32B',
  'qwen3.5-4b': 'Qwen3.5-4B',
  'gemma-3-27b': 'Gemma 3 27B',
  'qwen3-14b': 'Qwen3-14B',
  'gemma-3-12b': 'Gemma 3 12B',
  'qwen3-8b': 'Qwen3-8B',
  'gpt-oss-120b': 'gpt-oss-120b',
  'gpt-oss-20b': 'gpt-oss-20b',
  'llama-3.1-8b': 'Llama-3.1-8B-Instruct',
  'qwen3.5-2b': 'Qwen3.5-2B',
  'qwen2.5-1.5b': 'Qwen2.5-1.5B-Instruct',
  'qwen3-1.7b': 'Qwen3-1.7B',
};

const board: Leaderboard = {
  benchmark: 'interviewbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2141/',
  feed: FEED,
  terms: 'Table 3 from the InterviewBench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall static local-decision average score (%) across Questioning, Follow-up, Response, and Disruptive Event tasks (MCQ, CQA, and UCQA) from Table 3, with per-category means in parts.',
  parts: {
    questioning: { name: 'Questioning', unit: '%' },
    followUp: { name: 'Follow-up', unit: '%' },
    response: { name: 'Response', unit: '%' },
    disruptiveEvent: { name: 'Disruptive Event', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Questioning\s+Follow-up\s+Response\s+Disruptive Event/, /Table 3:\s*Static local-decision evaluation results/, 6000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([a-zA-Z][a-zA-Z0-9.\-]+)\s+((?:\d+\.\d+\s+){12}\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 13) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: nums[12],
        metrics: {
          questioning: round((nums[0] + nums[1] + nums[2]) / 3, 2),
          followUp: round((nums[3] + nums[4] + nums[5]) / 3, 2),
          response: round((nums[6] + nums[7] + nums[8]) / 3, 2),
          disruptiveEvent: round((nums[9] + nums[10] + nums[11]) / 3, 2),
        },
      });
    }
    if (rows.length < 23) throw new Error(`InterviewBench Table 3 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
