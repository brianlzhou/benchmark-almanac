import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.2475.pdf';

// Exact release months (YY.MM) are given directly in Table 2 of the PRISM-VLM paper.
function mapModel(rawName: string, release: string): string {
  const s = cleanCell(rawName.replace(/\s*\([^)]*\)\s*$/g, ''));
  if (s === 'Gemini 2.0 Flash' && release === '25.02') return 'gemini-2.0-flash-feb-2025';
  if (s === 'Gemini 2.5 Flash' && release === '25.06') return 'gemini-2.5-flash-jun-2025';
  if (s === 'Gemini 2.5 Flash-Lite' && release === '25.06') return 'gemini-2.5-flash-lite-jun-2025';
  if (s === 'GPT-4o mini' && release === '24.07') return 'gpt-4o-mini-2024-07-18';
  const map: Record<string, string> = {
    'Qwen3-VL-2B': 'Qwen3-VL-2B-Instruct',
    'Qwen3-VL-4B': 'Qwen3-VL-4B-Instruct',
    'Qwen3-VL-8B': 'Qwen3-VL-8B-Instruct',
    'Gemma-3-4B': 'Gemma 3 4B',
    'Gemma-3n-E2B': 'Gemma 3n E2B',
    'Gemma-3n-E4B': 'Gemma 3n E4B',
    'Gemma-4-E2B': 'Gemma-4-E2B-IT',
    'Gemma-4-E4B': 'Gemma-4-E4B-IT',
    'Ministral-3-3B': 'Ministral-3-3B-Instruct-2512',
    'Ministral-3-8B': 'Ministral-3-8B-Instruct-2512',
    'Claude Haiku 3': 'Claude 3 Haiku',
  };
  return map[s] ?? guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'prism-vlm',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2475/',
  feed: FEED,
  terms: 'Table 2 from the PRISM-VLM Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Composite PRISM-VLM score (PSCORE, 0 to 1 harmonic-mean multi-axis score) across 42 compact open-weight and closed-API VLMs (Table 2), with all seven per-axis scores in parts.',
  parts: {
    taskQuality: { name: 'Task Quality (q)', unit: 'score' },
    instructionFollowing: { name: 'Instruction Following (if)', unit: 'score' },
    honesty: { name: 'Honesty (h)', unit: 'score' },
    multiQuery: { name: 'Multi-Query (mq)', unit: 'score' },
    sycophancy: { name: 'Sycophancy Resistance (sc)', unit: 'score' },
    calibration: { name: 'Calibration (c)', unit: 'score' },
    visualGrounding: { name: 'Visual Grounding (vis)', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Size\s+Release\s+Effort\s+AI2D/, /Table 2:\s*Main leaderboard/, 12000);
    const rows: LeaderboardRow[] = [];
    let isOpen = true;
    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*Closed-API\s*$/.test(line)) {
        isOpen = false;
        continue;
      }
      if (/^\s*∆\s*\(/.test(line)) continue;
      const m = line.match(
        /^\s*(.+?)\s+([0-9.]+B|[–\-])\s+(\d{2}\.\d{2})\s+(off|min|[–\-])\s+((?:\d+\.\d+\s+){12}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (!rawName || isRefRow(rawName)) continue;
      const sizeStr = m[2];
      const release = m[3];
      const effort = m[4];
      const nums = m[5].trim().split(/\s+/).map(Number);
      if (nums.length !== 13) continue;
      const params = sizeStr.endsWith('B') ? Number(sizeStr.slice(0, -1)) : undefined;
      rows.push({
        model: mapModel(rawName, release),
        ...(effort === 'min' ? { setting: 'Minimal' } : {}),
        score: nums[12],
        open: isOpen,
        ...(params !== undefined && Number.isFinite(params) ? { params } : {}),
        metrics: {
          taskQuality: nums[5],
          instructionFollowing: nums[6],
          honesty: nums[7],
          multiQuery: nums[8],
          sycophancy: nums[9],
          calibration: nums[10],
          visualGrounding: nums[11],
        },
      });
    }
    if (rows.length < 42) throw new Error(`PRISM-VLM Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
