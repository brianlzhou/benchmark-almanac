import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.emnlp-main.162.pdf';

// Exact snapshots verified in Section 4.1 (Setup):
// GPT-4o (2024-08-06), GPT-4o-mini (2024-07-18), Claude-3.5-Sonnet (2024-10-22), Qwen-Max (2025-01-25).
// DeepSeek-V3 has no date stamp in the paper, so guardSnapshot keeps it unmatched.
const MODEL_MAP: Record<string, string> = {
  'Claude-3.5-Sonnet': 'Claude 3.5 Sonnet (October 2024)',
  'GPT-4o': 'gpt-4o-2024-08-06',
  'GPT-4o-Mini': 'gpt-4o-mini-2024-07-18',
  'Qwen-Max': 'Qwen2.5-Max',
  'Qwen2.5-0.5B-Instruct': 'Qwen2.5-0.5B',
  'Qwen2.5-1.5B-Instruct': 'Qwen2.5-1.5B',
  'Qwen2.5-3B-Instruct': 'Qwen2.5-3B',
  'Qwen2.5-14B-Instruct': 'Qwen2.5-14B',
};

const SETTINGS: Record<string, string> = {
  'Zero-shot': 'Zero-shot',
  'Zero-shot Chain-of-Thought': 'Zero-shot CoT',
  'Few-shot Chain-of-Thought': 'Few-shot CoT',
};

const board: Leaderboard = {
  benchmark: 'surge-code',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.162/',
  feed: FEED,
  terms: 'Table 5 from the SURGE EMNLP 2025 paper (2025.emnlp-main.162, ACL Anthology, CC BY 4.0).',
  headline: 'Overall average score (%) across all 15 SURGE surrogate code execution columns under zero-shot, zero-shot CoT, and few-shot CoT prompting from Table 5, with subset scores in parts.',
  parts: {
    ml: { name: 'Multi-Language (ML)', note: 'Mean of C++, Rust, Python, Julia, Java, and Others columns.' },
    cl: 'Competition-Level (CL)',
    rl: 'Repository-Level (RL)',
    sc: 'Scientific Computing (SC)',
    tc: 'Time Complexity (TC)',
    bg: { name: 'Buggy Code (BG)', note: 'Mean of C++, Java, and Python bug localization columns.' },
    dr: 'Dynamic Runtime (DR)',
    fl: 'Formal Language (FL)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /A\s+Complete Main Results/,
      /Table 5:\s*Performance of different models under different prompting strategies on SURGE/,
      16000,
    );
    const rows: LeaderboardRow[] = [];
    let setting: string | undefined;
    for (const line of sec.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (SETTINGS[trimmed]) {
        setting = SETTINGS[trimmed];
        continue;
      }
      if (!setting) continue;
      const m = trimmed.match(/^([A-Za-z][A-Za-z0-9._-]+)\s+((?:\d+\.\d+\s+){15}\d+\.\d+)$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]).replace(/^LLaMA-/, 'Llama-').replace(/^Qwen-2\.5-/, 'Qwen2.5-');
      if (isRefRow(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 16 || nums.some((n) => !Number.isFinite(n))) continue;
      const ml = round((nums[0] + nums[1] + nums[2] + nums[3] + nums[4] + nums[5]) / 6, 2);
      const bg = round((nums[10] + nums[11] + nums[12]) / 3, 2);
      rows.push({
        model: MODEL_MAP[rawName] ?? guardSnapshot(rawName),
        setting,
        score: nums[15],
        metrics: {
          ml,
          cl: nums[6],
          rl: nums[7],
          sc: nums[8],
          tc: nums[9],
          bg,
          dr: nums[13],
          fl: nums[14],
        },
      });
    }
    if (rows.length < 60) throw new Error(`surge-code: expected >=60 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
