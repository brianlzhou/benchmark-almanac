import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-nac-tables.ts';

// Full model names from Tables 1 and 2 of the paper
const MODEL_MAP: Record<string, string> = {
  'mPlug-owl': 'mPLUG-Owl-video',
  'Video-Llama': 'Video-LLaMA',
  'LLaVA-Next-video': 'LLaVA-Next-Video-7B',
  'Qwen2-VL': 'Qwen2-VL-7B',
  'Gemini Pro 1.5': 'Gemini 1.5 Pro (snapshot unspecified)',
};

const board: Leaderboard = {
  benchmark: 'actionatlas',
  static: 'paper',
  url: 'https://neurips.cc/virtual/2024/poster/97838',
  feed: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/f8643596721dbac71d67f89497323efe-Paper-Datasets_and_Benchmarks_Track.pdf',
  terms: 'Table 3 from the ActionAtlas paper in NeurIPS 2024 Datasets and Benchmarks Track (CC BY 4.0).',
  headline: 'Top-1 action recognition accuracy without action descriptions on ActionAtlas.',
  stats: {
    withDesc: { name: 'Accuracy With Description', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+3:\s*The accuracy improvements/, /of video tokens and inference FLOPs/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s{2,}(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s*$/);
      if (!m) continue;
      const key = cleanCell(m[1]);
      if (!key || isRefRow(key)) continue;
      rows.push({
        model: MODEL_MAP[key] ?? guardSnapshot(key),
        score: Number(m[2]),
        metrics: { withDesc: Number(m[3]) },
      });
    }
    return rows;
  },
};

export default board;
