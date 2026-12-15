import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-emnlp.1862/';
const PDF_URL = 'https://aclanthology.org/2026.findings-emnlp.1862.pdf';

const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'GPT-5.4': { model: 'GPT-5.4' },
  'Gemini 2.5 Pro': { model: guardSnapshot('Gemini 2.5 Pro') },
  'o4-mini': { model: 'o4-mini' },
  'Claude-Opus-4.6': { model: 'Claude Opus 4.6' },
  'GPT-5-mini': { model: 'GPT-5 mini' },
  'Gemini 2.5 Flash-Lite': { model: guardSnapshot('Gemini 2.5 Flash-Lite') },
  'DS-V3.2 (Thinking mode)': { model: 'DeepSeek-V3.2', setting: 'thinking' },
  'DS-V4-Flash': { model: 'DeepSeek-V4-Flash' },
  'GPT-4o': { model: guardSnapshot('GPT-4o') },
  'DS-V3.2': { model: 'DeepSeek-V3.2' },
  'DS-V4-Pro': { model: 'DeepSeek-V4-Pro' },
  'GPT-5-nano': { model: 'GPT-5 nano' },
  'Llama3.1-70B': { model: 'Llama-3.1-70B-Instruct' },
  'Llama3-70B': { model: 'Llama-3-70B-Instruct' },
  'Llama3-8B': { model: 'Llama-3-8B-Instruct' },
  'Qwen3.6-35B': { model: 'Qwen3.6-35B-A3B' },
  'Qwen3.5-122B': { model: 'Qwen3.5-122B-A10B' },
  'Qwen3.5-35B': { model: 'Qwen3.5-35B-A3B' },
  'Qwen3.5-9B': { model: 'Qwen3.5-9B' },
  'Qwen3.5-4B': { model: 'Qwen3.5-4B' },
  'Qwen3.5-2B': { model: 'Qwen3.5-2B' },
  'Qwen3.5-0.8B': { model: 'Qwen3.5-0.8B' },
  'Gemma3-27B': { model: 'Gemma 3 27B' },
  'Gemma2-27B': { model: 'Gemma 2 27B' },
  'Gemma2-9B': { model: 'Gemma 2 9B' },
  'Gemma4-E2B': { model: 'Gemma 4 E2B' },
  'Gemma2-2B': { model: 'Gemma-2-2B-IT' },
  'Mistral-Small3.2-24B': { model: 'Mistral Small 3.2' },
  'Mistral-7B': { model: guardSnapshot('Mistral-7B') },
};

const board: Leaderboard = {
  benchmark: 'agent-trident',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 1 and 13 from Findings of EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  stats: {
    hr: { name: 'Hallucination Rate', unit: '%', better: 'lower', note: 'Level-1 hallucination rate on unsolvable tasks (Table 1).' },
    psa: { name: 'Level-1 PSA', unit: '%', better: 'higher', note: 'Level-1 Perceived Solvability Accuracy (Table 1).' },
    tsr2: { name: 'Level-2 TSR', unit: '%', better: 'higher', note: 'Level-2 static planning Task Success Rate (Table 1).' },
    ppr2: { name: 'Level-2 PPR', unit: '%', better: 'higher', note: 'Level-2 static planning Plan Progress Rate (Table 1).' },
    tsr3: { name: 'Level-3 TSR', unit: '%', better: 'higher', note: 'Level-3 dynamic execution Task Success Rate averaged across ReAct, Reflexion, and Plan-and-Solve (Table 1).' },
    ppr3: { name: 'Level-3 PPR', unit: '%', better: 'higher', note: 'Level-3 dynamic execution Plan Progress Rate (Table 1).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t1Sec = sliceBetween(text, /Model\s+CCM\s+↑\s+HR\s+↓\s+PSA\s+↑/i, /Table\s+1:\s+Overall results on TRIDENT/i, 6000);

    const rows: LeaderboardRow[] = [];
    let isLocal = false;
    for (const line of t1Sec.split(/\r?\n/)) {
      if (/Locally deployed models/i.test(line)) { isLocal = true; continue; }
      const m = line.match(/^\s*([A-Za-z0-9.() -]+?)[⋆*]?\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      const info = MODEL_MAP[raw] ?? { model: guardSnapshot(raw) };
      rows.push({
        model: info.model,
        ...(info.setting ? { setting: info.setting } : {}),
        open: isLocal,
        score: Number(m[2]),
        metrics: {
          hr: Number(m[3]),
          psa: Number(m[4]),
          tsr2: Number(m[5]),
          ppr2: Number(m[6]),
          tsr3: Number(m[7]),
          ppr3: Number(m[8]),
        },
      });
    }

    if (rows.length !== 29) {
      throw new Error(`agent-trident: expected 29 models in Table 1, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
