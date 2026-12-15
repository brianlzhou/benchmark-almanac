import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1877.pdf';

const MODEL_MAP: Record<string, string> = {
  'Claude-3.5-Haiku': 'Claude 3.5 Haiku',
  'o3-mini': 'o3-mini',
  'DeepSeek-V3.2': 'DeepSeek-V3.2',
  'Qwen3-30B-A3B-Instruct': 'Qwen3-30B-A3B-Instruct-2507',
  'Qwen2.5-32B-Instruct': 'Qwen2.5-32B-Instruct',
  'Qwen2.5-14B-Instruct': 'Qwen2.5-14B',
  'Qwen2.5-7B-Instruct': 'Qwen2.5-7B-Instruct',
  'InternLM2.5-7B-chat': 'InternLM2.5-7B-Chat',
  'InternLM2.5-20B-chat': 'InternLM2.5-20B-Chat',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Llama-3.1-70B': 'Llama-3.1-70B-Instruct',
  'CodeLlama-7B-Instruct': 'CodeLlama-7B-Instruct',
  'DeepSeek-Coder-V2-Lite-Instruct': 'DeepSeek-Coder-V2-Lite-Instruct',
  'DeepSeek-Coder-6.7B-Instruct': 'DeepSeek Coder 6.7B',
  'Qwen3-Coder-30B-A3B-Instruct': 'Qwen3-Coder-30B-A3B-Instruct',
  'Qwen2.5-Coder-7B-Instruct': 'Qwen2.5-Coder-7B-Instruct',
  'Qwen2.5-Coder-32B-Instruct': 'Qwen2.5-Coder-32B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'simpledevqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1877/',
  feed: FEED,
  terms: 'Table 1 from the SimpleDevQA Findings of ACL 2026 paper (2026.findings-acl.1877, ACL Anthology, CC BY 4.0).',
  stats: {
    correct: { name: 'Correct', unit: '%', better: 'higher' },
    incorrect: { name: 'Incorrect', unit: '%', better: 'lower' },
    notAttempted: { name: 'Not Attempted (NA)', unit: '%', better: 'lower' },
    cga: { name: 'Correct Given Attempted (CGA)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Closed-Source Large Language Models/, /Table 1:\s*Results of different models/, 5000);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9.\-]+)\s+(?:General LLM|Code LLM)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?|-)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const tokens = m[7] === '-' ? undefined : round(Number(m[7]), 2);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round(Number(m[6]) * 100, 1),
        ...(tokens !== undefined ? { tokens } : {}),
        metrics: {
          correct: round(Number(m[2]) * 100, 1),
          incorrect: round(Number(m[3]) * 100, 1),
          notAttempted: round(Number(m[4]) * 100, 1),
          cga: round(Number(m[5]) * 100, 1),
        },
      });
    }

    if (rows.length < 18) throw new Error(`simpledevqa: expected 18 rows from Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
