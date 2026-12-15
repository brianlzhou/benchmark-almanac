import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://raw.githubusercontent.com/mlresearch/v267/main/assets/chi25b/chi25b.pdf';

const MODEL_MAP: Record<string, string> = {
  'LLAVA-NI': 'LLaVA-NeXT-Interleave',
  'LLAVA-NV': 'LLaVA-NeXT-Video',
  'LLAVA-O': 'LLaVA-OneVision',
  Minicpmv2: 'MiniCPM-V 2.0',
  Qwen2: 'Qwen2-VL (size unspecified)',
  'GPT-4o': 'GPT-4o (snapshot unspecified)',
};

const board: Leaderboard = {
  benchmark: 'eva-bench-embodied',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v267/chi25b.html',
  feed: FEED,
  terms: 'Table 1 from the EVA-Bench ICML 2025 paper (PMLR v267, CC BY 4.0).',
  headline: 'Action-description GPT-4o automatic evaluator score on EVA-Bench (Table 1), with BLEU-1, METEOR, ROUGE-L, CIDEr, and SPICE in stats.',
  stats: {
    bleu1: { name: 'BLEU-1', unit: 'score' },
    meteor: { name: 'METEOR', unit: 'score' },
    rougeL: { name: 'ROUGE-L', unit: 'score' },
    cider: { name: 'CIDEr', unit: 'score' },
    spice: { name: 'SPICE', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 1\.\s*Action-Description results/, /6\.1\.\s*Video Question Answering/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)(?:\s*\([^)]+\))?\s+[×✓]\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: Number(m[8]),
        metrics: {
          bleu1: Number(m[2]),
          meteor: Number(m[3]),
          rougeL: Number(m[4]),
          cider: Number(m[5]),
          spice: Number(m[6]),
        },
      });
    }
    if (rows.length < 10) throw new Error('EVA-Bench Table 1 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
