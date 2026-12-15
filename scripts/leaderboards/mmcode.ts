import { cleanCell, pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.42.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.findings-emnlp.42/';

export default {
  benchmark: 'mmcode',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MMCode (ACL Anthology 2024.findings-emnlp.42, Table 2), licensed under CC BY 4.0.',
  headline:
    'Overall Pass@1 (%) across all 12 visual algorithmic problem categories under the canonical Vision + Language Inputs evaluation in Table 2 of the MMCode paper (ACL Anthology 2024.findings-emnlp.42). Higher is better. Text-only blind controls are excluded, and exact API snapshots follow Table 2 labels.',
  aliases: {
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
    'LLaVA-1.5-13B': 'llava-v1-5-13b',
    'QWEN-VL': 'qwen-vl-chat',
    'Gemini Pro Vision': 'gemini-1-0-pro-vision',
    'GPT-4V (gpt-4-vision-preview)': 'gpt-4v',
    'GPT-4o (gpt-4o-2024-05-13)': 'gpt-4o-may-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Vision \+ Language Inputs/i, /Table 2:\s*Pass@1/i, 2000);
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][A-Za-z0-9.\- ()]+?)\s+((?:\d+\.\d+\s+){12}\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const model = cleanCell(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 13) continue;
      rows.push({ model, score: nums[12] });
    }
    if (rows.length !== 6) throw new Error(`mmcode: expected 6 multimodal rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
