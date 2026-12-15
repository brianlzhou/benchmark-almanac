import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.emnlp-main.115.pdf';

// Section 4.3 specifies that all six open-source local models are deployed via Ollama (default quantized tags)
// without citing full-precision Hugging Face checkpoints, so we append "-Ollama" without slashes or parentheses
// to keep them distinct from unquantized catalog entries.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o',
  'GLM4-plus': 'GLM-4-Plus',
  'Qwen2.5 (7B)': 'Qwen2.5-7B-Ollama',
  'DeepSeek-R1 (7B)': 'DeepSeek-R1-7B-Ollama',
  'GLM4 (9B)': 'GLM-4-9B-Ollama',
  'LLaMA3.1 (8B)': 'Llama-3.1-8B-Ollama',
  'Mistral (7B)': 'Mistral-7B-Ollama',
  'Gemma2 (9B)': 'Gemma-2-9B-Ollama',
};

const board: Leaderboard = {
  benchmark: 'condambigqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2502.01523',
  feed: FEED,
  terms: 'Table 2 from the CondAmbigQA EMNLP 2025 paper (2025.emnlp-main.115, ACL Anthology, CC BY 4.0).',
  headline: 'Combined score on CondAmbigQA from Table 2, with Condition, Answer, and Citation G-Eval scores in parts and Answer Count Difference in stats.',
  parts: {
    conditionScore: { name: 'Condition Score', group: 'Component', unit: 'score' },
    answerScore: { name: 'Answer Score', group: 'Component', unit: 'score' },
    citationScore: { name: 'Citation Score', group: 'Component', unit: 'score' },
  },
  stats: {
    ansCountDiff: { name: 'Difference of Answer Count', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Condition\s+Answer\s+Citation/,
      /Table 2:\s*Main experiment scores/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ()]+?)\s+(0\.\d+)\s*±\s*0\.\d+\s+(0\.\d+)\s*±\s*0\.\d+\s+(0\.\d+)\s*±\s*0\.\d+\s+(0\.\d+)\s+([+−-]\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName) || /Average/i.test(rawName)) continue;
      const mapped = MODEL_MAP[rawName] ?? rawName;
      const diffVal = Number(m[6].replace(/−/g, '-'));
      rows.push({
        model: guardSnapshot(mapped),
        score: Number(m[5]),
        metrics: {
          conditionScore: Number(m[2]),
          answerScore: Number(m[3]),
          citationScore: Number(m[4]),
          ansCountDiff: diffVal,
        },
      });
    }
    if (rows.length !== 8) throw new Error(`condambigqa: expected 8 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
