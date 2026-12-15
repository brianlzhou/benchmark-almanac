import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.655.pdf';

// Exact OpenRouter model slugs verified in Table 8 (Appendix).
// GPT 4o (openai/gpt-4o) and Claude 3.5 Sonnet (anthropic/claude-3.5-sonnet) lack snapshot dates
// and remain unmatched via guardSnapshot.
const MODEL_MAP: Record<string, string> = {
  'Gemma 3 27B': 'gemma-3-27b-it',
  'Qwen 2.5 72B': 'Qwen2.5-72B-Instruct',
  'Llama 4 Maverick': 'Llama-4-Maverick-17B-128E-Instruct',
  'DeepSeek V3': 'DeepSeek-V3-0324',
  'Gemini 2.5 Pro': 'Gemini 2.5 Pro (Mar 2025)',
};

const board: Leaderboard = {
  benchmark: 'mole',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.655/',
  feed: FEED,
  terms: 'Table 4 and Table 9 from the MOLE Findings of EMNLP 2025 paper (2025.findings-emnlp.655, ACL Anthology, CC BY 4.0).',
  headline: 'Weighted average metadata extraction score (%) across all six dataset language categories from Table 4, with per-category scores in parts and full-run USD cost and total tokens from Table 9.',
  costPer: 'run',
  parts: {
    ar: 'Arabic',
    en: 'English',
    jp: 'Japanese',
    fr: 'French',
    ru: 'Russian',
    multi: 'Multilingual',
  },
  stats: {
    totalTokens: { name: 'Total Run Tokens (LaTeX Input)', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t4 = sliceBetween(text, /Table 4:\s*Results of all models on the main categories/, /we highlight the annotated papers/, 3000);
    const t9 = sliceBetween(text, /Table 9:\s*Input, output, and total tokens and cost in USD/, /groups in the Arabic subset/, 2500);

    const runMeta = new Map<string, { totalTokens: number; cost: number }>();
    for (const line of t9.split(/\r?\n/)) {
      const m = line.trim().match(/^(.+?)\s+(\d{6,})\s+(\d{4,})\s+(\d{6,})\s+([\d.]+)$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      runMeta.set(label, { totalTokens: Number(m[4]), cost: Number(m[5]) });
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t4.split(/\r?\n/)) {
      const m = line.trim().match(/^(.+?)\s+((?:\d+\.\d+\s+){6}\d+\.\d+)$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (!label || isRefRow(label) || /^Keyword$/i.test(label)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 7 || nums.some((n) => !Number.isFinite(n))) continue;
      const meta = runMeta.get(label);
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score: nums[6],
        ...(meta ? { cost: meta.cost } : {}),
        metrics: {
          ar: nums[0],
          en: nums[1],
          jp: nums[2],
          fr: nums[3],
          ru: nums[4],
          multi: nums[5],
          ...(meta ? { totalTokens: meta.totalTokens } : {}),
        },
      });
    }
    if (rows.length < 7) throw new Error(`mole: expected 7 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
