import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.acl-long.1112.pdf';

// Exact model names verified in Appendix Tables 8 through 18.
// Claude 3.5 Sonnet, GPT-4o, Gemini 1.5 Pro, and Gemini 1.5 Flash lack explicit snapshot dates
// and remain unmatched via guardSnapshot.
const MODEL_MAP: Record<string, string> = {
  'Claude 3.5 Haiku': 'claude-3-5-haiku-20241022',
  'Llama- 3.1 405B': 'Llama 3.1-405B',
  'Llama 3.1 405B': 'Llama 3.1-405B',
  'Qwen2.5 72B': 'Qwen2.5-72B-Instruct',
  'Llama 3.3 70B': 'Llama-3.3-70B-Instruct',
  'Llama 3.1 70B': 'Llama-3.1-70B-Instruct',
  'Gemma 2 27b': 'Gemma 2 27B',
  'Gemma 2 9b': 'gemma-2-9b-it',
  'Qwen2.5 7B': 'Qwen2.5-7B-Instruct',
  'Llama 3.1 8B': 'Llama-3.1-8B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'tumlu',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.1112/',
  feed: FEED,
  terms: 'Table 2 from the TUMLU ACL 2025 paper (2025.acl-long.1112, ACL Anthology, CC BY 4.0).',
  headline: 'Mean 5-shot multiple-choice accuracy (%) across all nine Turkic languages on TUMLU-mini from Table 2, with per-language accuracies in parts.',
  parts: {
    aze: 'Azerbaijani',
    crh: 'Crimean Tatar',
    kaa: 'Karakalpak',
    kaz: 'Kazakh',
    kir: 'Kyrgyz',
    tat: 'Tatar',
    tur: 'Turkish',
    uig: 'Uyghur',
    uzb: 'Uzbek',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Model\s+mean\s+aze\s+crh\s+kaa\s+kaz\s+kir\s+tat\s+tur\s+uig\s+uzb/,
      /Table 2\.\s*Average 5-shot performance/,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.trim().match(/^(.+?)\s+((?:\d+\.\d+\s+){9}\d+\.\d+)$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (!label || isRefRow(label)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 10 || nums.some((n) => !Number.isFinite(n))) continue;
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        setting: '5-shot',
        score: nums[0],
        metrics: {
          aze: nums[1],
          crh: nums[2],
          kaa: nums[3],
          kaz: nums[4],
          kir: nums[5],
          tat: nums[6],
          tur: nums[7],
          uig: nums[8],
          uzb: nums[9],
        },
      });
    }
    if (rows.length < 13) throw new Error(`tumlu: expected 13 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
