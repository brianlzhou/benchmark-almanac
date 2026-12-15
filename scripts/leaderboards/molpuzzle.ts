import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-nac-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Claude-3-opus': 'Claude 3 Opus',
  'Gemini-pro': 'Gemini 1.0 Pro',
};

const board: Leaderboard = {
  benchmark: 'molpuzzle',
  static: 'paper',
  url: 'https://neurips.cc/virtual/2024/poster/97472',
  feed: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/f2b9e8e7a36d43ddfd3d55113d56b1e0-Paper-Datasets_and_Benchmarks_Track.pdf',
  terms: 'Table 2 from the MolPuzzle paper in NeurIPS 2024 Datasets and Benchmarks Track (CC BY 4.0).',
  headline: 'Exact-match accuracy (scaled to percentage) on end-to-end multimodal molecular structure elucidation puzzles.',
  stats: {
    maccsFts: { name: 'MACCS Fingerprint Tanimoto Similarity', unit: 'score' },
    rdkFts: { name: 'RDKit Fingerprint Tanimoto Similarity', unit: 'score' },
    morganFts: { name: 'Morgan Fingerprint Tanimoto Similarity', unit: 'score' },
    levenshtein: { name: 'Levenshtein Distance', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+2:\s*The performance of LLMs and human baseline in solving MolPuzzle/, /4\.1\.2|the reasoning ability required/, 3000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s{2,}(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s*$/);
      if (!m) continue;
      const key = cleanCell(m[1]);
      if (!key || isRefRow(key)) continue;
      rows.push({
        model: MODEL_MAP[key] ?? guardSnapshot(key),
        score: round(Number(m[2]) * 100, 1),
        metrics: {
          levenshtein: Number(m[3]),
          maccsFts: Number(m[5]),
          rdkFts: Number(m[6]),
          morganFts: Number(m[7]),
        },
      });
    }
    return rows;
  },
};

export default board;
