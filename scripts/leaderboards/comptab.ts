import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1279.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-5': 'GPT-5',
  'GPT-o1': 'o1',
  'GLM 4.6': 'GLM-4.6',
  'GLM 4.7': 'GLM-4.7',
  'Claude-4': 'Claude 4 (tier unspecified)',
  'ERNIE-4.5-Turbo': 'ERNIE-4.5-Turbo (variant unspecified)',
  'Gemini-3-pro-preview': 'Gemini 3 Pro',
  'Qwen2-7B': 'Qwen2-7B-Instruct',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Qwen3-8B': 'Qwen3-8B',
  'Qwen3-14B': 'Qwen3-14B',
  'Qwen3-32B': 'Qwen3-32B',
  // Footnote 1 on page 27766 explicitly points to huggingface.co/Qwen/QwQ-32B-Preview.
  'QwQ-32B': 'QwQ-32B-Preview',
  'Qwen3-Coder-480B': 'Qwen3-Coder-480B-A35B-Instruct',
  'Llama2-7B': 'Llama-2-7B-Chat',
  'Llama3-8B': 'Llama-3-8B-Instruct',
  'Llama3.1-8B': 'Llama-3.1-8B-Instruct',
  'Llama3.1-70B': 'Llama-3.1-70B-Instruct',
  'CodeLlama-7B': 'CodeLlama-7B-Instruct',
  'CodeLlama-13B': 'CodeLlama-13B-Instruct',
  'CodeLlama-34B': 'CodeLlama-34B-Instruct',
  'Deepseek-Coder-1.3B': 'DeepSeek Coder 1.3B',
  'Deepseek-Coder-6.7B': 'DeepSeek Coder 6.7B',
  'Deepseek-Coder-33B': 'DeepSeek Coder 33B',
  'DeepSeek-Coder-V2': 'DeepSeek-Coder-V2 (variant unspecified)',
  'MiniMax-M1': 'MiniMax-M1 (context variant unspecified)',
  'Gemma-7B': 'Gemma 7B',
  'Gemma2-9B': 'Gemma 2 9B',
  'Gemma2-27B': 'Gemma 2 27B',
  'CompTabLLMLlama3.1-8B': 'CompTabLLM-Llama3.1-8B',
  'CompTabLLMQwen3-8B': 'CompTabLLM-Qwen3-8B',
};

const board: Leaderboard = {
  benchmark: 'comptab',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1279/',
  feed: FEED,
  terms: 'Table 2 from the CompTab ACL 2026 paper (2026.acl-long.1279, ACL Anthology, CC BY 4.0).',
  parts: {
    ambiguity: { name: 'Ambiguity', group: 'Category', unit: '%' },
    transposed: { name: 'Transposed', group: 'Category', unit: '%' },
    outliers: { name: 'Outliers', group: 'Category', unit: '%' },
    merge: { name: 'Merge', group: 'Category', unit: '%' },
    missing: { name: 'Missing', group: 'Category', unit: '%' },
    multiHop: { name: 'Multi-hop', group: 'Category', unit: '%' },
  },
  stats: {
    dpAvg: { name: 'Direct Prompting (DP) Mean', unit: '%', better: 'higher' },
    pyAgentAvg: { name: 'PyAgent Mean', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*Exact match \(%\) of different LLMs on CompTab/, /4\.5\s+Ablation Experiment|stable: even capable/, 8000);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)(?:\([^)]*\))?\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/^Human/i.test(raw)) continue;
      const vals = m.slice(2, 14).map(Number);
      const avg = Number(m[14]);
      const dpAvg = (vals[0] + vals[2] + vals[4] + vals[6] + vals[8] + vals[10]) / 6;
      const pyAvg = (vals[1] + vals[3] + vals[5] + vals[7] + vals[9] + vals[11]) / 6;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round(avg, 2),
        metrics: {
          ambiguity: round((vals[0] + vals[1]) / 2, 2),
          transposed: round((vals[2] + vals[3]) / 2, 2),
          outliers: round((vals[4] + vals[5]) / 2, 2),
          merge: round((vals[6] + vals[7]) / 2, 2),
          missing: round((vals[8] + vals[9]) / 2, 2),
          multiHop: round((vals[10] + vals[11]) / 2, 2),
          dpAvg: round(dpAvg, 2),
          pyAgentAvg: round(pyAvg, 2),
        },
      });
    }

    if (rows.length < 38) throw new Error(`comptab: expected 38 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
