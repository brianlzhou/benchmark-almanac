import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://raw.githubusercontent.com/mlresearch/v267/main/assets/jiang25o/jiang25o.pdf';

const MODEL_MAP: Record<string, string> = {
  'C O C OTAB': 'CoCoTab',
  'Qwen2-VL': 'Qwen2-VL (size unspecified)',
  'GPT-4o': 'GPT-4o (snapshot unspecified)',
  'LLaVA-1.6-7B': 'LLaVA-v1.6-7B',
  'LLaVA-1.6-13B': 'LLaVA-v1.6-13B',
  shareGPT4V: 'ShareGPT4V',
  Docowl: 'DocOwl',
};

const board: Leaderboard = {
  benchmark: 'mmtu-lamda',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v267/jiang25o.html',
  feed: FEED,
  terms: 'Table 5 from the MMTU ICML 2025 paper (PMLR v267, CC BY 4.0).',
  headline: 'Mean visual table understanding accuracy (%) across Individual Elements (IE), Rows/Columns (RC), Compositional Conditions (CC), and Calculation/Reasoning (CR) from Table 5.',
  parts: {
    ie: { name: 'Individual Elements (IE)', unit: '%' },
    rc: { name: 'Rows and Columns (RC)', unit: '%' },
    cc: { name: 'Compositional Conditions (CC)', unit: '%' },
    cr: { name: 'Calculation and Reasoning (CR)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 5\.\s*Accuracy performance comparison on existing benchmarks/, /Table 6\./, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s+((?:0\.\d{2}\s+){6}0\.\d{2})\s*$/);
      if (!m) continue;
      const raw = m[1].replace(/\s+/g, ' ').trim();
      if (isRefRow(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      const ie = round(nums[0] * 100, 1);
      const rc = round(nums[1] * 100, 1);
      const cc = round(nums[2] * 100, 1);
      const cr = round(nums[3] * 100, 1);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((ie + rc + cc + cr) / 4, 2),
        metrics: { ie, rc, cc, cr },
      });
    }
    if (rows.length < 13) throw new Error('MMTU Table 5 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
