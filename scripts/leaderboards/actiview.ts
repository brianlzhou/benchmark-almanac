import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.acl-long.376.pdf';

// Exact API version and backbone specifications from Appendix D Table 9.
const MODEL_MAP: Record<string, string> = {
  'Gemini-1.5-pro': 'Gemini 1.5 Pro',
  'Claude 3.5 Sonnet': 'claude-3-5-sonnet-20240620',
  'Qwen2-VL': 'Qwen2-VL-7B',
  'mPLUG-Owl3': 'mPLUG-Owl3-7B',
  'LLaVA-OneVision': 'LLaVA-OneVision-7B',
  'LLaVA-1.6 7B': 'llava-v1.6-vicuna-7b',
  'LLaVA-1.6 13B': 'llava-v1.6-vicuna-13b',
  'mPLUG-Owl2-7B': 'mPLUG-Owl2-Llama2-7B',
  'DeepSeek-VL2': 'DeepSeek-VL2 (size unspecified)',
};

const board: Leaderboard = {
  benchmark: 'actiview',
  static: 'paper',
  url: 'https://arxiv.org/abs/2410.04659',
  feed: FEED,
  terms: 'Tables 9 and 12 from the ActiView ACL 2025 paper (2025.acl-long.376, ACL Anthology, CC BY 4.0).',
  headline: 'Active perception Model AVG accuracy (%) across Zooming and four Shifting splits (Shift-R, Shift-E, Shift-M, Shift-H) from Table 12, with per-split accuracies in parts and Full Image and Single View reference accuracies in stats.',
  aliases: {
    'mPLUG-Owl2-Llama2-7B': 'mplug-owl2-llama2-7b',
  },
  parts: {
    zooming: { name: 'Zooming', group: 'Active Perception', unit: '%' },
    shiftR: { name: 'Shift-R (Random)', group: 'Shifting', unit: '%' },
    shiftE: { name: 'Shift-E (Easy)', group: 'Shifting', unit: '%' },
    shiftM: { name: 'Shift-M (Medium)', group: 'Shifting', unit: '%' },
    shiftH: { name: 'Shift-H (Hard)', group: 'Shifting', unit: '%' },
  },
  stats: {
    fullImage: { name: 'Full Image Accuracy (Upper Reference)', unit: '%', better: 'higher' },
    singleView: { name: 'Single View Accuracy (Lower Reference)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Full image\s+Zooming\s+Single View\s+Shift-R\s+Shift-E\s+Shift-M\s+Shift-H/,
      /Table 12:\s*The evaluation of active perception abilities/i,
      6000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+((?:\d+\.\d+\s+){7}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 8) continue;
      const [fullImage, zooming, singleView, shiftR, shiftE, shiftM, shiftH, avg] = nums;
      const mapped = MODEL_MAP[rawName] ?? rawName;
      rows.push({
        model: guardSnapshot(mapped),
        score: avg,
        metrics: {
          zooming,
          shiftR,
          shiftE,
          shiftM,
          shiftH,
          fullImage,
          singleView,
        },
      });
    }
    if (rows.length !== 32) throw new Error(`actiview: expected 32 rows from Table 12, got ${rows.length}`);
    return rows;
  },
};

export default board;
