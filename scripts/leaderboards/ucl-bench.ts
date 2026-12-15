import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween, parsePdfRows } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-naacl.444.pdf';

// Table 10 (p. 22) lists full model names and checkpoints.
const MODEL_MAP: Record<string, string> = {
  'Qwen 7B': 'Qwen-7B-Chat',
  'Qwen 14B': 'Qwen-14B-Chat',
  'Qwen 72B': 'Qwen-72B-Chat',
  'Qwen-2.5 7B': 'Qwen2.5-7B-Instruct',
  'Yi 34B': 'Yi-34B-Chat',
  'Baichuan2 7B': 'Baichuan2-7B-Chat',
  'Baichuan2 13B': 'Baichuan2-13B-Chat',
  'Deepseek 67B': 'DeepSeek-LLM-67B-Chat',
  // Table 10 lists 21B active params and Base Model DeepSeek-V2.5, so guard against stale V2-May-2024 match.
  'DeepSeek-V2-Chat': 'DeepSeek-V2-Chat (21B / V2.5 unspecified)',
  'ChatGLM3 6B': 'ChatGLM3-6B',
  'GLM-4-9B-Chat': 'GLM-4-9B-Chat',
  'Internlm 7B': 'InternLM-Chat-7B',
  'Internlm 20B': 'InternLM-Chat-20B',
  'InternLM-2.5 7B': 'InternLM2.5-7B-Chat',
  'GPT-4': guardSnapshot('GPT-4'),
  'OpenAI o1-mini': 'o1-mini',
  'OpenAI o1-preview': 'o1-preview',
  'Wisdom. 7B': 'Wisdom-Interrogatory-7B',
  'DISC-Law 13B': 'DISC-LawLLM-13B',
  'Fuzi-Mingcha 7B': 'Fuzi-Mingcha-6B',
};

const board: Leaderboard = {
  benchmark: 'ucl-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-naacl.444/',
  feed: FEED,
  terms: 'Table 3 from the UCL-Bench Findings of NAACL 2025 paper (2025.findings-naacl.444, ACL Anthology, CC BY 4.0).',
  parts: {
    remembering: { name: 'Remembering (Task 1-1)', group: 'Cognitive Level' },
    understanding: { name: 'Understanding (Tasks 2-1 to 2-5)', group: 'Cognitive Level' },
    applying: { name: 'Applying (Tasks 3-1 to 3-3)', group: 'Cognitive Level' },
    analyzing: { name: 'Analyzing (Tasks 4-1 to 4-5)', group: 'Cognitive Level' },
    evaluating: { name: 'Evaluating (Tasks 5-1 to 5-2)', group: 'Cognitive Level' },
    creating: { name: 'Creating (Tasks 6-1 to 6-6)', group: 'Cognitive Level' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Figure 5:\s*Average winning rate of 15 LLMs/, /Table 3:\s*Evaluation results of UCL-bench/i, 12000);
    const parsed = parsePdfRows(sec, { minNums: 23, maxNums: 23 });
    const mean = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const model = MODEL_MAP[r.label] ?? guardSnapshot(r.label);
      const t = r.nums;
      // 22 tasks in Table 3 ordered by Bloom's 6 cognitive levels (1, 5, 3, 5, 2, 6) + AVG at index 22.
      rows.push({
        model,
        score: round(t[22], 1),
        metrics: {
          remembering: round(t[0], 1),
          understanding: mean(t.slice(1, 6)),
          applying: mean(t.slice(6, 9)),
          analyzing: mean(t.slice(9, 14)),
          evaluating: mean(t.slice(14, 16)),
          creating: mean(t.slice(16, 22)),
        },
      });
    }
    if (rows.length !== 20) throw new Error(`ucl-bench: expected 20 rows from Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
