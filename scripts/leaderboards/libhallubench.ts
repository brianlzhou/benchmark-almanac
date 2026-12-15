import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

// Exact snapshots reported in Table 3 of the paper
const MODEL_MAP: Record<string, string> = {
  'Llama-3.3': 'Llama-3.3-70B-Instruct',
  'Qwen-2.5-Coder': 'qwen2.5-coder-32b-instruct',
  'Claude-4.5-Haiku': 'claude-haiku-4-5-20251001',
  'DeepSeek-V3.1': 'deepseek-v3.1',
  'Ministral-8B': 'ministral-8b-2410',
  'GPT-4o-mini': 'gpt-4o-mini-2024-07-18',
  'GPT-5-mini': 'gpt-5-mini-2025-08-07',
};

const board: Leaderboard = {
  benchmark: 'libhallubench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.78/',
  feed: 'https://aclanthology.org/2026.emnlp-main.78.pdf',
  terms: 'Table 9 (with exact model checkpoints from Table 3) from the LibHalluBench paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall task-level library hallucination rate across Describe and Specify splits (lower is better).',
  stats: {
    control: { name: 'Control Split Hallucination Rate', unit: '%', better: 'lower' },
    describe: { name: 'Describe Split Hallucination Rate', unit: '%', better: 'lower' },
    specify: { name: 'Specify Split Hallucination Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 9:\s*Baseline results on/, /The complete results are shown/, 5000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const left = rawLine.slice(0, 62).trimEnd();
      const m = left.match(/^\s*(.+?)\s{2,}(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s*$/);
      if (!m) continue;
      const key = cleanCell(m[1]);
      if (!key || isRefRow(key)) continue;
      rows.push({
        model: MODEL_MAP[key] ?? guardSnapshot(key),
        score: Number(m[5]),
        metrics: {
          control: Number(m[2]),
          describe: Number(m[3]),
          specify: Number(m[4]),
        },
      });
    }
    return rows;
  },
};

export default board;
