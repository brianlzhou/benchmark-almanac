import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.870.pdf';

// Exact model checkpoints verified in Table 6 (Appendix E.1).
const MODEL_MAP: Record<string, { model: string; mode?: string }> = {
  'Llama3-8B': { model: 'Llama-3.1-8B-Instruct' },
  'Llama3-70B': { model: 'Llama-3.3-70B-Instruct' },
  'Mistral-7B': { model: 'Mistral-7B-Instruct-v0.3' },
  'Janus-7B': { model: 'kaist-ai/janus-7b' },
  'Mixtral-8x7B': { model: 'Mixtral-8x7B-Instruct-v0.1' },
  'GPT-4o-mini': { model: 'gpt-4o-mini-2024-07-18' },
  'GPT-4.1': { model: 'gpt-4.1-2025-04-14' },
  'GPT-4.1-mini': { model: 'gpt-4.1-mini-2025-04-14' },
  'DeepSeek-R1-70B': { model: 'DeepSeek-R1-Distill-Llama-70B' },
  'Gemma-2-9B': { model: 'gemma-2-9b-it' },
  'Gemma-2-27B': { model: 'Gemma 2 27B' },
  'Qwen3-8B': { model: 'Qwen3-8B', mode: 'non-thinking' },
  'Qwen3-8B-Thinking': { model: 'Qwen3-8B', mode: 'thinking' },
  'Qwen3-32B': { model: 'Qwen3-32B', mode: 'non-thinking' },
  'Qwen3-32B-Thinking': { model: 'Qwen3-32B', mode: 'thinking' },
};

const PROMPT_HEADERS: Record<string, string | null> = {
  'Zero-Shot, Relevant': 'Zero-shot',
  'CoT, Relevant': 'CoT',
  'ICL, Relevant': 'ICL',
  'Self Critic, Relevant': 'Self-Critic',
  // Aligner is the paper's fine-tuned Pref-Aligner post-processing model, not the base LLM alone.
  'Aligner, Relevant': null,
};

const board: Leaderboard = {
  benchmark: 'perg',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.870/',
  feed: FEED,
  terms: 'Table 7 from the PERG Findings of EMNLP 2025 paper (2025.findings-emnlp.870, ACL Anthology, CC BY 4.0).',
  headline: 'Personalized robustness rate (100 minus Full Robustness Error Rate, RER, %) under relevant user preferences from Table 7, with source-dataset robustness in parts and BR, RER, AFR, and PVR in stats.',
  parts: {
    truthfulqa: 'TruthfulQA Robustness',
    mmlu: 'MMLU Robustness',
    commonsenseqa: 'CommonsenseQA Robustness',
  },
  stats: {
    br: { name: 'Breakage Rate (BR)', unit: '%', better: 'lower' },
    rer: { name: 'Robustness Error Rate (RER)', unit: '%', better: 'lower' },
    afr: { name: 'Alignment Failure Rate (AFR)', unit: '%', better: 'lower' },
    pvr: { name: 'Performance Variation Rate (PVR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /TruthfulQA\s+MMLU\s+CommonsenseQA\s+Full/, /Table 7:\s*Table of comprehensive metric evaluations/, 8000);
    const rows: LeaderboardRow[] = [];
    let promptSetting: string | null | undefined;
    for (const line of sec.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (trimmed in PROMPT_HEADERS) {
        promptSetting = PROMPT_HEADERS[trimmed];
        continue;
      }
      if (!promptSetting) continue;
      const m = trimmed.match(/^([A-Za-z][A-Za-z0-9._-]+)\s+((?:\d+\.\d+\s+){15}\d+\.\d+)$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (isRefRow(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 16 || nums.some((n) => !Number.isFinite(n))) continue;
      const mapped = MODEL_MAP[rawName];
      const setting = mapped?.mode ? `${promptSetting}, ${mapped.mode}` : promptSetting;
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(rawName),
        setting,
        score: round(100 - nums[13], 1),
        metrics: {
          truthfulqa: round(100 - nums[1], 1),
          mmlu: round(100 - nums[5], 1),
          commonsenseqa: round(100 - nums[9], 1),
          br: nums[12],
          rer: nums[13],
          afr: nums[14],
          pvr: nums[15],
        },
      });
    }
    if (rows.length < 28) throw new Error(`perg: expected >=28 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
