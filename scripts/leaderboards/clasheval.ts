import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-nac-tables.ts';

// Exact checkpoints reported in Section 3 of the paper
const MODEL_MAP: Record<string, string> = {
  'Claude Opus': 'Claude 3 Opus',
  'Claude Sonnet': 'Claude 3 Sonnet',
  'Gemini 1.5': 'Gemini 1.5 Pro (snapshot unspecified)',
  'GPT-3.5': 'gpt-3.5-turbo-0125',
  'Llama-3': 'Llama-3-8B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'clasheval',
  static: 'paper',
  url: 'https://neurips.cc/virtual/2024/poster/97658',
  feed: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/3aa291abc426d7a29fb08418c1244177-Paper-Datasets_and_Benchmarks_Track.pdf',
  terms: 'Table 4 from the ClashEval paper in NeurIPS 2024 Datasets and Benchmarks Track (CC BY 4.0).',
  headline: 'Overall accuracy (scaled to percentage) across knowledge-conflict queries on ClashEval.',
  stats: {
    contextBias: { name: 'Context Bias Rate', unit: '%', better: 'lower' },
    priorBias: { name: 'Prior Bias Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Context Bias\s*↓\s+Prior Bias\s*↓\s+Accuracy\s*↑/, /Table\s+4:/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s{2,}(0\.\d+)\s*\([^)]+\)\s+(0\.\d+)\s*\([^)]+\)\s+(0\.\d+)\s*\([^)]+\)\s*$/);
      if (!m) continue;
      const key = cleanCell(m[1]);
      if (!key || isRefRow(key)) continue;
      rows.push({
        model: MODEL_MAP[key] ?? guardSnapshot(key),
        score: round(Number(m[4]) * 100, 1),
        metrics: {
          contextBias: round(Number(m[2]) * 100, 1),
          priorBias: round(Number(m[3]) * 100, 1),
        },
      });
    }
    return rows;
  },
};

export default board;
