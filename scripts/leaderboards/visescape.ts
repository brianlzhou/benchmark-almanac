import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.emnlp-main.810.pdf';

// Exact model checkpoints verified in Appendix A.1 (Model List):
// Claude 3.5 Sonnet -> claude-3-5-sonnet-20241022, GPT-4o -> gpt-4o-2024-08-06.
// GPT-4o-mini, Gemini-1.5-Pro, and Gemini-2.0-Flash lack snapshot dates in A.1 and remain guarded.
const MODEL_MAP: Record<string, string> = {
  'Claude 3.5 Sonnet': 'Claude 3.5 Sonnet (October 2024)',
  'GPT-4o': 'gpt-4o-2024-08-06',
  'Qwen2.5VL-32B': 'Qwen2.5-VL-32B-Instruct',
  'InternVL2.5-38B': 'InternVL2.5-38B',
  'InternVL2-40B': 'InternVL2-40B',
  'LLaVA-v1.6-34B': 'llava-v1.6-34b',
  'LLaVA-OneVision-7B': 'llava-onevision-qwen2-7b-ov',
};

const board: Leaderboard = {
  benchmark: 'visescape',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.810/',
  feed: FEED,
  terms: 'Table 3 from the VisEscape EMNLP 2025 paper (2025.emnlp-main.810, ACL Anthology, CC BY 4.0).',
  headline: 'Escape room Success Rate (SR, %) averaged across 20 virtual escape rooms under BaseAgent (reference baseline) and VisEscaper (memory and reasoning agent) from Table 3, with Goal Completion (GC), SPL, and average steps in stats.',
  harnesses: 'system',
  reference: ['BaseAgent'],
  stats: {
    gc: { name: 'Goal Completion (GC)', unit: '%', better: 'higher' },
    spl: { name: 'Success Weighted by Path Length (SPL)', unit: '%', better: 'higher' },
    steps: { name: 'Average Steps', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /BaseAgent\s*→\s*VisEscaper/,
      /Table 3:\s*Comparison of performance before and after applying/,
      3500,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.trim().match(
        /^(.+?)\s+([\d.]+)\s*→\s*([\d.]+)\s*\([^)]*\)\s+([\d.]+)\s*→\s*([\d.]+)\s*\([^)]*\)\s+([\d.]+)\s*→\s*([\d.]+)\s*\([^)]*\)\s+([\d.]+)\s*→\s*([\d.]+)\s*\([^)]*\)$/,
      );
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (!label || isRefRow(label)) continue;
      const model = MODEL_MAP[label] ?? guardSnapshot(label);
      rows.push({
        model,
        harness: 'BaseAgent',
        score: Number(m[2]),
        metrics: {
          gc: Number(m[4]),
          spl: Number(m[6]),
          steps: Number(m[8]),
        },
      });
      rows.push({
        model,
        harness: 'VisEscaper',
        score: Number(m[3]),
        metrics: {
          gc: Number(m[5]),
          spl: Number(m[7]),
          steps: Number(m[9]),
        },
      });
    }
    if (rows.length < 20) throw new Error(`visescape: expected 20 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
