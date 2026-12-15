import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.545.pdf';

const MODEL_MAP: Record<string, string> = {
  'ds-vl2-tiny': 'DeepSeek-VL2-Tiny',
  'ds-vl2-small': 'DeepSeek-VL2-Small',
  'ds-vl2': 'DeepSeek-VL2',
  'internvl2.5-2b': 'InternVL2.5-2B',
  'internvl2.5-4b': 'InternVL2.5-4B',
  'internvl2.5-8b': 'InternVL2.5-8B',
  'internvl3-2b': 'InternVL3-2B',
  'internvl3-9b': 'InternVL3-9B',
  'llava-nextvideo-7b': 'LLaVA-NeXT-Video-7B',
  'llava-onevision-7b': 'LLaVA-OneVision-7B',
  'qwen2-vl-2b': 'Qwen2-VL-2B',
  'qwen2-vl-7b': 'Qwen2-VL-7B',
  'qwen2.5-vl-3b': 'Qwen2.5-VL-3B',
  'qwen2.5-vl-7b': 'Qwen2.5-VL-7B',
  'qwen2.5-vl-32b': 'Qwen2.5-VL-32B',
  'qwen2.5-vl-72b': 'Qwen2.5-VL-72B',
};

const board: Leaderboard = {
  benchmark: 'addriftbench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.545/',
  feed: FEED,
  terms: 'Table 2 from the AdDriftBench Findings of EMNLP 2025 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Average video-advertisement violation detection F1 (%) across eight monthly data-drift periods (Table 2), with average precision, recall, and stability drift metric (SDM F1) in stats.',
  stats: {
    avgPrecision: { name: 'Average Precision', unit: '%' },
    avgRecall: { name: 'Average Recall', unit: '%' },
    sdmF1: { name: 'Stability Drift Metric (SDM F1)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /202408\s+.*Avg\s+SDM/, /Table 2:\s*The comparative performance/, 9000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([a-z0-9.\-]+)\s+((?:0?\.\d+|1\.0)(?:\s+(?:0?\.\d+|1\.0)){29})\s*$/i);
      if (!m) continue;
      const raw = m[1].trim().toLowerCase();
      if (isRefRow(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      // 8 months * 3 (24) + Avg P/R/F1 (24,25,26) + SDM P/R/F1 (27,28,29)
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? m[1].trim()),
        score: round(nums[26] * 100, 1),
        metrics: {
          avgPrecision: round(nums[24] * 100, 1),
          avgRecall: round(nums[25] * 100, 1),
          sdmF1: round(nums[29] * 100, 1),
        },
      });
    }
    if (rows.length < 16) throw new Error('AdDriftBench Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
