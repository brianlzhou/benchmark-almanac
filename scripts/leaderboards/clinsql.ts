import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.eacl-long.64.pdf';

// Exact canonical model versions and release months documented in Table 7 of the ClinSQL EACL 2026 paper.
function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  if (s === 'Grok-4-Fast-Reason.') return { model: 'Grok 4 Fast', setting: 'Reasoning' };
  if (s === 'Grok-4-Fast-Non-Reason.') return { model: 'Grok 4 Fast', setting: 'Non-reasoning' };
  const map: Record<string, string> = {
    'GPT-5-mini': 'gpt-5-mini-2025-08-07',
    'GPT-5-nano': 'gpt-5-nano-2025-08-07',
    'GPT-5': 'gpt-5-chat-2025-08-07',
    'GPT-4.1': 'gpt-4.1-2025-04-14',
    'OpenAI o4-mini': 'o4-mini-2025-04-16',
    'Gemini-2.5-Pro': 'gemini-2.5-pro-jun-2025',
    'Gemini-2.5-Flash': 'gemini-2.5-flash-jun-2025',
    'Mistral-Medium': 'Mistral Medium 3',
    'DeepSeek-R1': 'DeepSeek-R1-0528',
    'DeepSeek-V3.1': 'DeepSeek-V3.1',
    'Qwen3-Coder-480B-A35B-Ins.': 'Qwen3-Coder-480B-A35B-Instruct',
    'Qwen3-235B-A22B-Ins.': 'Qwen3-235B-A22B-Instruct-2507',
    'Qwen3-235B-A22B-Think.': 'Qwen3-235B-A22B-Thinking-2507',
    'Qwen3-Next-80B-A3B-Ins.': 'Qwen3-Next-80B-A3B-Instruct',
    'Qwen3-Next-80B-A3B-Think.': 'Qwen3-Next-80B-A3B-Thinking',
    'Llama-4-Maverick-17B-128E-Ins.': 'Llama-4-Maverick-17B-128E-Instruct',
    'Llama-4-Scout-17B-16E-Ins.': 'Llama-4-Scout-17B-16E-Instruct',
    'Baichuan-M2-32B': 'Baichuan-M2-32B',
    'MedGemma-27B': 'medgemma-27b-text-it',
    'SQLCoder-7B-2': 'SQLCoder-7B-2',
  };
  return { model: map[s] ?? guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'clinsql',
  static: 'paper',
  url: 'https://aclanthology.org/2026.eacl-long.64/',
  feed: FEED,
  terms: 'Tables 4 and 7 from the ClinSQL EACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Average test-set rubric execution score (%) on ClinSQL with CoT prompting and self-refinement (Table 4), with difficulty-tier execution scores in parts and SQL score and validation execution score in stats.',
  parts: {
    easyExec: { name: 'Easy Execution', unit: '%' },
    mediumExec: { name: 'Medium Execution', unit: '%' },
    hardExec: { name: 'Hard Execution', unit: '%' },
  },
  stats: {
    testSql: { name: 'Average Test SQL Score', unit: '%', better: 'higher' },
    valExec: { name: 'Average Validation Execution', unit: '%', better: 'higher' },
    valSql: { name: 'Average Validation SQL Score', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Avg\.\s*Validation\s+Avg\.\s*Test/, /Table 4:\s*SQL score and execution score/, 5000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s{2,}((?:\d+\.\d+\s+){9}\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 10) continue;
      const { model, setting } = mapModel(raw);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: nums[9],
        metrics: {
          easyExec: nums[1],
          mediumExec: nums[3],
          hardExec: nums[5],
          valSql: nums[6],
          valExec: nums[7],
          testSql: nums[8],
        },
      });
    }
    if (rows.length < 22) throw new Error(`ClinSQL Table 4 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
