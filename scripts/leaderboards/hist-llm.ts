import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'hist-llm',
  static: 'paper',
  url: 'https://neurips.cc/virtual/2024/poster/97439',
  feed: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/38cc5cba8e513547b96bc326e25610dc-Paper-Datasets_and_Benchmarks_Track.pdf',
  terms: 'Table 1 from the Hist-LLM paper in NeurIPS 2024 Datasets and Benchmarks Track (CC BY 4.0).',
  headline: '4-choice balanced accuracy with chain-of-thought prompting on historical knowledge questions.',
  stats: {
    bal2: { name: '2-Choice Balanced Accuracy', unit: '%' },
    adj4: { name: '4-Choice Adjusted Balanced Accuracy', unit: '%' },
    adj2: { name: '2-Choice Adjusted Balanced Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+1:\s*Overall performance of models with chain/, /and Gemini\. In the Appendix/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s{2,}(\d+\.\d+)\s*\[[^\]]+\]\s+(\d+\.\d+)\s*\[[^\]]+\]\s+(\d+\.\d+)\s*\[[^\]]+\]\s+(\d+\.\d+)\s*\[[^\]]+\]\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const isFp8 = /\(FP8\)/i.test(raw);
      const model = raw.replace(/\s*\(FP8\)/i, '').trim();
      rows.push({
        model: guardSnapshot(model),
        ...(isFp8 ? { setting: 'FP8' } : {}),
        score: Number(m[2]),
        metrics: {
          bal2: Number(m[3]),
          adj4: Number(m[4]),
          adj2: Number(m[5]),
        },
      });
    }
    return rows;
  },
};

export default board;
