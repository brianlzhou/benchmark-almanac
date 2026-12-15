import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'LLAMA-3.1-405B': 'Llama-3.1-405B',
  'GPT-4O-MINI': 'GPT-4o-mini (snapshot unspecified)',
  'LLAMA-3.3-70B': 'Llama-3.3-70B',
  '3.5-HAIKU': 'Claude-3.5-Haiku',
  'GPT-4O': 'GPT-4o (snapshot unspecified)',
  '3.5-SONNET': 'Claude 3.5 Sonnet (snapshot unspecified)',
  'QWEN2.5-72B': 'Qwen2.5-72B',
  FLASH: 'Gemini-2.0-Flash-Exp',
  QWQ: 'QwQ',
  'R1-LLAMA-70B': 'DeepSeek-R1-Distill-Llama-70B',
  'O1-MINI': 'o1-mini',
  'FLASH-THINKING': 'Gemini 2.0 Flash Thinking Exp (snapshot unspecified)',
  O1: 'o1',
  'O3-MINI': 'o3-mini',
};

const board: Leaderboard = {
  benchmark: 'mathconstruct',
  static: 'paper',
  costPer: 'run',
  url: 'https://proceedings.mlr.press/v267/balunovic25a.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v267/main/assets/balunovic25a/balunovic25a.pdf',
  terms: 'Table 2 from the MathConstruct paper in ICML 2025 (PMLR v267).',
  headline: 'Average accuracy across constructive competition mathematics problems and their variations.',
  aliases: {
    'Gemini-2.0-Flash-Exp': 'gemini-2-0-flash-dec-2024',
  },
  stats: {
    robustAcc: { name: 'Robust Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 2:\s*Main results of our evaluation/, /We report two key metrics/, 6000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      // Table 2 is in the right column (char offset >= 55)
      const right = rawLine.slice(55).trim();
      const m = right.match(/^(.+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+|N\/A)\s*$/);
      if (!m) continue;
      const collapsed = cleanCell(m[1]).replace(/\s+/g, '').toUpperCase();
      const model = MODEL_MAP[collapsed] ?? guardSnapshot(collapsed);
      const cost = m[4] === 'N/A' ? undefined : Number(m[4]);
      rows.push({
        model,
        score: Number(m[2]),
        ...(cost !== undefined ? { cost } : {}),
        metrics: { robustAcc: Number(m[3]) },
      });
    }
    return rows;
  },
};

export default board;
