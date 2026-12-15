import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'hc-refloco',
  static: 'paper',
  url: 'https://neurips.cc/virtual/2024/poster/97836',
  feed: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/80f0cd0305f7741659304f5325f3bf6d-Paper-Datasets_and_Benchmarks_Track.pdf',
  terms: 'Table 2 from the HC-RefLoCo paper in NeurIPS 2024 Datasets and Benchmarks Track (CC BY 4.0).',
  headline: 'Overall Val+Test mean accuracy (mAcc) across 24 multimodal models on human-centric referring expression comprehension.',
  stats: {
    acc50: { name: 'Val+Test Acc@0.5', unit: '%' },
    acc75: { name: 'Val+Test Acc@0.75', unit: '%' },
    acc90: { name: 'Val+Test Acc@0.9', unit: '%' },
    testMacc: { name: 'Test mAcc', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+2:\s*Performance evaluation across 24 models/, /Image Size\./, 6000);
    const parsed = parsePdfRows(sec, 6, 8);
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (r.nums.length !== 6) continue;
      const name = cleanCell(r.label.replace(/\[[^\]]*\]/g, '').trim());
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: guardSnapshot(name),
        score: r.nums[3],
        metrics: {
          acc50: r.nums[0],
          acc75: r.nums[1],
          acc90: r.nums[2],
          testMacc: r.nums[5],
        },
      });
    }
    return rows;
  },
};

export default board;
